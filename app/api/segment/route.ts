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
    const {
      image,
      use_m2m = false,
      points_per_side = 32,
      pred_iou_thresh = 0.88,
      stability_score_thresh = 0.95,
      point_coords,
      point_labels
    } = await request.json();

    // SAM-2 model on Replicate
    // Version: fe97b453a6455861e3bac769b441ca1f1086110da7466dbb65cf1eecfd60dc83

    console.log("Sending to SAM-2:", {
      image: image.slice(0, 50) + "...",
      use_m2m,
      point_coords,
    });

    // Prepare input object
    const input: any = {
      image,
      points_per_side,
      pred_iou_thresh,
      stability_score_thresh,
    };

    // Only add point prompts if provided, otherwise default to m2m (if use_m2m is true)
    if (point_coords && point_labels) {
      input.click_coordinates = JSON.stringify(point_coords);
      input.click_labels = JSON.stringify(point_labels);
      input.use_m2m = false; // Ensure m2m is off when using points
    } else {
      input.use_m2m = use_m2m;
    }

    const output = await replicate.run(
      "meta/sam-2:fe97b453a6455861e3bac769b441ca1f1086110da7466dbb65cf1eecfd60dc83",
      { input }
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

    // Process the output to ensure everything is serializable
    const processedOutput: any = { ...output };

    if (processedOutput.combined_mask) {
      processedOutput.combined_mask = toStringUrl(processedOutput.combined_mask);
    }

    if (Array.isArray(processedOutput.individual_masks)) {
      processedOutput.individual_masks = processedOutput.individual_masks.map(toStringUrl);
    }

    return NextResponse.json({ output: processedOutput });
  } catch (error: any) {
    console.error("Error processing SAM-2 request:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process image", details: error.toString() },
      { status: 500 }
    );
  }
}
