import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Button, LoadingSpinner } from "./ui";

interface InteractiveSegmenterProps {
    imageUrl: string;
    onSegmentationComplete: (maskUrl: string) => void;
}

export function InteractiveSegmenter({ imageUrl, onSegmentationComplete }: InteractiveSegmenterProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [maskUrl, setMaskUrl] = useState<string | null>(null);
    const [clickPosition, setClickPosition] = useState<{ x: number; y: number } | null>(null);
    const imageRef = useRef<HTMLImageElement>(null);

    const handleImageClick = async (e: React.MouseEvent<HTMLDivElement>) => {
        if (isLoading || !imageRef.current) return;

        const rect = imageRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Set click position for visual feedback
        setClickPosition({ x, y });

        // Calculate coordinates relative to the original image size
        const scaleX = imageRef.current.naturalWidth / rect.width;
        const scaleY = imageRef.current.naturalHeight / rect.height;

        const realX = Math.round(x * scaleX);
        const realY = Math.round(y * scaleY);

        setIsLoading(true);
        setMaskUrl(null); // Clear previous mask

        try {
            const response = await fetch("/api/segment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    image: imageUrl,
                    // Switch to point prompting
                    use_m2m: false,
                    point_coords: [[realX, realY]],
                    point_labels: [1], // 1 for foreground
                    points_per_side: 32,
                    pred_iou_thresh: 0.7, // Lowered from 0.88 to capture more details
                    stability_score_thresh: 0.80, // Lowered from 0.95 to be less strict
                }),
            });

            const data = await response.json();

            if (data.output) {
                // SAM-2 output is an object: { combined_mask: string, individual_masks: string[] }
                // We want the combined mask or the first individual mask.
                let mask = null;

                if (typeof data.output === 'string') {
                    mask = data.output;
                } else if (Array.isArray(data.output)) {
                    mask = data.output[0];
                } else if (typeof data.output === 'object') {
                    // Try common keys for SAM outputs
                    mask = data.output.combined_mask || (data.output.individual_masks && data.output.individual_masks[0]);
                }

                if (mask && typeof mask === 'string') {
                    setMaskUrl(mask);
                    onSegmentationComplete(mask);
                } else {
                    console.error("Could not extract mask from output. Output:", JSON.stringify(data.output));
                    alert("Failed to get mask from model output.");
                }
            }
        } catch (error) {
            console.error("Segmentation error:", error);
            alert("Failed to segment image.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center space-y-4 w-full max-w-3xl">
            <div className="relative w-full aspect-video bg-gray-100 rounded-lg overflow-hidden cursor-crosshair group" onClick={handleImageClick}>
                <Image
                    ref={imageRef as any}
                    src={imageUrl}
                    alt="To segment"
                    fill
                    className="object-contain"
                    unoptimized
                />

                {/* Click Marker */}
                {clickPosition && (
                    <div
                        className="absolute w-4 h-4 bg-red-500 border-2 border-white rounded-full transform -translate-x-1/2 -translate-y-1/2 pointer-events-none shadow-md z-20 animate-pulse"
                        style={{ left: clickPosition.x, top: clickPosition.y }}
                    />
                )}

                {maskUrl && (
                    <div className="absolute inset-0 pointer-events-none z-10 opacity-60">
                        <Image
                            src={maskUrl}
                            alt="Mask"
                            fill
                            className="object-contain"
                            unoptimized
                        />
                    </div>
                )}

                {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 z-30">
                        <LoadingSpinner />
                    </div>
                )}

                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/75 text-white px-4 py-2 rounded-full text-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-30">
                    Click anywhere to segment
                </div>
            </div>

            <div className="text-sm text-gray-500">
                Click on the object you want to modify.
            </div>
        </div>
    );
}
