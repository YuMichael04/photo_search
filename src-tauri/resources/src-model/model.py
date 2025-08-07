import json
import os
import sys
import mlx.core as mx
from mlx_vlm import load, generate
from mlx_vlm.prompt_utils import apply_chat_template
from mlx_vlm.utils import load_config
from pydantic import BaseModel

# Load the model
model_path = (
    "/Users/qmp/.cache/modelscope/hub/models/mlx-community/gemma-3n-E2B-it-4bit"
)
model, processor = load(model_path)
config = load_config(model_path)


class VisionResult(BaseModel):
    path: str
    content: str


def vision(image: list[str]) -> list[VisionResult]:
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

    return data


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
            print(json.dumps({"cmd": "bye"}))
            sys.stdout.flush()
            sys.exit(0)

        elif cmd == "vision":
            try:
                result = vision(msg.get("data"))
                output = [doc.model_dump() for doc in result]
                print(json.dumps(output))
            except Exception as e:
                print(json.dumps({"error": str(e)}))
            sys.stdout.flush()

        else:
            print(json.dumps({"error": "Unknown command"}))
            sys.stdout.flush()


if __name__ == "__main__":
    main()
