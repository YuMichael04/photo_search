import base64
from dataclasses import dataclass
from functools import cache
import os
import sys
import json
from typing import List
from pydantic import BaseModel, TypeAdapter
from sentence_transformers import SentenceTransformer
from pymilvus import CollectionSchema, DataType, FieldSchema, MilvusClient

client = MilvusClient("/Users/qmp/Desktop/rag/.test_img.db")
COLLECTION_NAME = "test_img"


@cache
def get_embedding_model():
    return SentenceTransformer(
        "/Users/qmp/.cache/modelscope/hub/models/Qwen/Qwen3-Embedding-0.6B"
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

    res = client.search(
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


def save_vector(param: List[ImageVectorItem]):
    init_vector()

    client.insert(
        collection_name=COLLECTION_NAME,
        data=[
            {
                "path": item.path,
                "vector": get_embedding_model().encode([item.content]).tolist(),
                "content": item.content,
            }
            for item in param
        ],
    )


def delete_vector(param: List[str]):
    init_vector()

    client.delete(
        collection_name=COLLECTION_NAME,
        expr=f"path in {param}",
    )


def init_vector():
    if client.has_collection("test_img"):
        return

    index_params = MilvusClient.prepare_index_params()
    index_params.add_index(field_name="vector", index_type="FLAT", metric_type="COSINE")

    client.create_collection(
        collection_name="test_img",
        schema=CollectionSchema(
            [
                FieldSchema("id", DataType().INT64, is_primary=True, auto_id=True),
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

        try:
            msg: dict = json.loads(line.strip())
        except json.JSONDecodeError:
            print(json.dumps({"error": "Invalid JSON"}))
            sys.stdout.flush()
            continue

        cmd = msg.get("cmd")

        if cmd == "exit":
            print(json.dumps({"cmd": cmd, "data": "bye"}))
            sys.stdout.flush()
            sys.exit(0)

        elif cmd == "search":
            try:
                result = search(msg.get("data"))
                output = [doc.model_dump() for doc in result]
                print(json.dumps(output))
            except Exception as e:
                print(json.dumps({"error": str(e)}))
            sys.stdout.flush()

        elif cmd == "save":
            try:
                save_vector(
                    TypeAdapter(List[ImageVectorItem]).validate_python(msg.get("data"))
                )
                print(json.dumps({"cmd": cmd}))
            except Exception as e:
                print(json.dumps({"error": str(e)}))
            sys.stdout.flush()

        elif cmd == "delete":
            try:
                delete_vector(msg.get("data"))
                print(json.dumps({"cmd": cmd}))
            except Exception as e:
                print(json.dumps({"error": str(e)}))
            sys.stdout.flush()

        else:
            print(json.dumps({"error": "Unknown command"}))
            sys.stdout.flush()


if __name__ == "__main__":
    main()
