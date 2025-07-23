import {
  AutoProcessor,
  AutoModelForImageTextToText,
  load_image,
  TextStreamer,
} from "@huggingface/transformers";

// Load processor and model
const model_id = "/Users/qmp/.cache/modelscope/hub/models/onnx-community/gemma-3n-E2B-it-ONNX";
const processor = await AutoProcessor.from_pretrained(model_id);
const model = await AutoModelForImageTextToText.from_pretrained(model_id, {
  dtype: {
    embed_tokens: "q8",
    audio_encoder: "q4",
    vision_encoder: "q8",
    decoder_model_merged: "q4",
  },
  device: "auto", // NOTE: WebGPU support coming soon!
});


const command = process.argv[2];

switch (command) {
  case 'vision':
    const img = process.argv[3];
    console.log(`vision, ${img}`);
    // Prepare prompt
    const messages = [
      {
        role: "user",
        content: [
          { type: "image" },
          { type: "text", text: "Describe this image in detail." },
        ],
      },
    ];
    const prompt = processor.apply_chat_template(messages, {
      add_generation_prompt: true,
    });

    // Prepare inputs
    // const url = "https://huggingface.co/datasets/huggingface/documentation-images/resolve/main/bee.jpg";
    const image = await load_image(img);
    const inputs = await processor(prompt, image, null, {
      add_special_tokens: false,
    });

    // Generate output
    const outputs = await model.generate({
      ...inputs,
      max_new_tokens: 512,
      do_sample: false,
      streamer: new TextStreamer(processor.tokenizer, {
        skip_prompt: true,
        skip_special_tokens: false,
        // callback_function: (text) => { /* Do something with the streamed output */ },
      }),
    });

    // Decode output
    const decoded = processor.batch_decode(
      outputs.slice(null, [inputs.input_ids.dims.at(-1), null]),
      { skip_special_tokens: true },
    );
    console.log(decoded[0]);
    break;
  case 'embedding':
    break;
  default:
    console.error(`unknown command ${command}`);
    process.exit(1);
}