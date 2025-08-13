from functools import cache
import json
import logging
import os
from pathlib import Path
import sys
import mlx.core as mx
from mlx_vlm import load, generate
from mlx_vlm.prompt_utils import apply_chat_template
from mlx_vlm.utils import load_config
from pydantic import BaseModel, TypeAdapter
from modelscope import snapshot_download
from modelscope.hub.callback import ProgressCallback
import base64
from dataclasses import dataclass
from sentence_transformers import SentenceTransformer
from pymilvus import CollectionSchema, DataType, FieldSchema, MilvusClient


base_path = Path(os.getenv("PHOTO_SEARCH_PATH"))


logging.basicConfig(
    level=logging.DEBUG,
    filename=base_path.joinpath("data/model.log"),
    filemode="a+",
)

COLLECTION_NAME = "test_img"


class DownloadProgress(ProgressCallback):

    n: int = 0

    def __init__(self, filename: str, file_size: int):
        super().__init__(filename, file_size)

    def update(self, size: int):
        self.n += size
        print(
            json.dumps(
                {"current": self.n, "total": self.file_size, "status": "downloading"}
            )
        )
        sys.stdout.flush()

    def end(self): ...


def download_model(model_id) -> str:
    return snapshot_download(
        model_id=model_id,
        local_dir=str(base_path.joinpath("models").joinpath(model_id)),
        progress_callbacks=[DownloadProgress],
    )


# Load the model
@cache
def load_model() -> tuple:
    model_path = base_path.joinpath("models/mlx-community/gemma-3n-E2B-it-4bit")
    model, processor = load(model_path)
    config = load_config(model_path)
    return model, processor, config


class VisionResult(BaseModel):
    path: str
    content: str


def vision(image: list[str]) -> list[VisionResult]:

    model, processor, config = load_model()

    prompt = "Describe this image in detail."

    # Apply chat template
    formatted_prompt = apply_chat_template(processor, config, prompt, num_images=1)

    # Generate output
    data = []
    for path in image:
        output = generate(
            model, processor, formatted_prompt, [path], verbose=False, max_tokens=1024
        )
        content = ""
        if isinstance(output, tuple):
            content = output[0]
        else:
            content = output.text
        data.append(VisionResult(path=path, content=content))

        logging.info(f"Vision Recgnize image: {path}")

    return data


@cache
def get_milvus_client():
    return MilvusClient(str(base_path.joinpath("data/photov.db")))


@cache
def get_embedding_model():
    return SentenceTransformer(
        str(base_path.joinpath("models/Qwen/Qwen3-Embedding-0.6B"))
    )


def image_to_base64(path: str) -> str:
    with open(path, "rb") as img_file:
        encoded = base64.b64encode(img_file.read()).decode("utf-8")
        return f"data:image/{str(path.split('.')[-1]).lower()};base64,{encoded}"


class SearchItem(BaseModel):
    path: str
    img: str
    content: str
    score: float


def search(keywords: str):
    init_vector()

    embeddings = get_embedding_model().encode([keywords]).tolist()

    res = get_milvus_client().search(
        COLLECTION_NAME,
        embeddings,
        anns_field="vector",
        output_fields=["path", "content"],
        limit=10,
    )
    return [
        SearchItem(
            path=doc["entity"]["path"],
            # img=image_to_base64(doc["entity"]["path"]),
            img="",
            content=doc["entity"]["content"],
            score=doc["distance"],
        )
        for doc in res[0]
    ]


@dataclass
class ImageVectorItem:
    path: str
    # vector: list[list[float]]
    content: str


def save_vector(param: list[ImageVectorItem]):
    init_vector()

    load_model.cache_clear()

    get_milvus_client().insert(
        collection_name=COLLECTION_NAME,
        data=[
            {
                "path": item.path,
                "vector": get_embedding_model().encode([item.content]).tolist()[0],
                "content": item.content,
            }
            for item in param
        ],
    )


def delete_vector(param: list[str]):
    init_vector()

    get_milvus_client().delete(
        collection_name=COLLECTION_NAME,
        expr=f"path in {param}",
    )


def init_vector():
    if get_milvus_client().has_collection(COLLECTION_NAME):
        return

    index_params = MilvusClient.prepare_index_params()
    index_params.add_index(field_name="vector", index_type="FLAT", metric_type="COSINE")

    get_milvus_client().create_collection(
        collection_name=COLLECTION_NAME,
        schema=CollectionSchema(
            [
                FieldSchema("id", DataType.INT64, is_primary=True, auto_id=True),
                FieldSchema("vector", DataType.FLOAT_VECTOR, dim=1024),
                FieldSchema("path", DataType.VARCHAR, max_length=500),
                FieldSchema("content", DataType.VARCHAR, max_length=1000),
            ]
        ),
        index_params=index_params,
    )


def main():
    while True:
        line = sys.stdin.readline()
        if not line:
            break  # EOF，安全退出

        if os.getppid() == 1:
            break

        output = None
        try:
            msg: dict = json.loads(line.strip())
            logging.info(f"Received message: {msg}")

            cmd = msg.get("cmd")
            match cmd:

                case "vision":
                    result = vision(msg.get("data"))
                    output = [doc.model_dump() for doc in result]

                case "download":
                    model_dir = download_model(msg.get("data"))
                    output = {
                        "model_dir": model_dir,
                        "status": "done",
                        "message": "Download completed",
                    }

                case "search":
                    result = search(msg.get("data"))
                    output = [doc.model_dump() for doc in result]

                case "save":
                    save_vector(
                        TypeAdapter(list[ImageVectorItem]).validate_python(
                            msg.get("data")
                        )
                    )
                    output = {"cmd": cmd}

                case "delete":
                    delete_vector(msg.get("data"))
                    output = {"cmd": cmd}

                case _:
                    output = {"error": "Unknown command"}

        except Exception as e:
            output = {"error": e, "traceback": e.__traceback__}

        finally:
            print(json.dumps(output))
            sys.stdout.flush()
            logging.info(f"Output message: {output}")


if __name__ == "__main__":
    main()
