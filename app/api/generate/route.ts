import { NextResponse } from "next/server";
import Replicate from "replicate";

const replicate = new Replicate({
    auth: process.env.REPLICATE_API_TOKEN,
});

export async function POST(request: Request) {
    if (!process.env.REPLICATE_API_TOKEN) {
        return NextResponse.json(
            { error: "REPLICATE_API_TOKEN is not set" },
            { status: 500 }
        );
    }

    try {
        const { image, mask, prompt, reference_image } = await request.json();

        // Nano Banana (Gemini 2.5 Flash Image)
        // Version: 858e56734846d24469ed35a07ca2161aaf4f83588d7060e32964926e1b73b7be

        const imageInput = [image];
        if (mask) imageInput.push(mask);
        if (reference_image) imageInput.push(reference_image);

        const output = await replicate.run(
            "google/nano-banana:858e56734846d24469ed35a07ca2161aaf4f83588d7060e32964926e1b73b7be",
            {
                input: {
                    prompt,
                    image_input: imageInput,
                    output_format: "jpg",
                },
            }
        );

        // Helper function to ensure we get a string URL
        const toStringUrl = (val: any) => {
            if (typeof val === 'string') return val;
            if (val && typeof val === 'object') {
                if (val.toString) return val.toString();
                if (val.url) return val.url;
                if (val.href) return val.href;
            }
            return val;
        };

        let processedOutput: any = output;
        if (Array.isArray(processedOutput)) {
            processedOutput = processedOutput.map(toStringUrl);
        } else {
            processedOutput = toStringUrl(processedOutput);
        }

        console.log("Nano Banana Processed Output:", JSON.stringify(processedOutput, null, 2));
        return NextResponse.json({ output: processedOutput });
    } catch (error: any) {
        console.error("Error processing Nano Banana request:", error);
        return NextResponse.json(
            { error: error.message || "Failed to generate image", details: error.toString() },
            { status: 500 }
        );
    }
}
