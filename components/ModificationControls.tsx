import { useState } from "react";
import { Button, Input, LoadingSpinner } from "./ui";
import { ImageUploader } from "./ImageUploader";
import Image from "next/image";

interface ModificationControlsProps {
    onGenerate: (prompt: string, referenceImage: string | null) => void;
    isGenerating: boolean;
}

export function ModificationControls({ onGenerate, isGenerating }: ModificationControlsProps) {
    const [prompt, setPrompt] = useState("");
    const [referenceImage, setReferenceImage] = useState<File | null>(null);
    const [referenceImageUrl, setReferenceImageUrl] = useState<string | null>(null);

    const handleReferenceUpload = (file: File) => {
        setReferenceImage(file);
        const url = URL.createObjectURL(file);
        setReferenceImageUrl(url);
    };

    const handleSubmit = () => {
        if (!prompt) return;

        // If there's a reference image, we need to convert it to base64 or upload it somewhere.
        // For this prototype, let's convert to base64 to send to our API.
        if (referenceImage) {
            const reader = new FileReader();
            reader.onloadend = () => {
                onGenerate(prompt, reader.result as string);
            };
            reader.readAsDataURL(referenceImage);
        } else {
            onGenerate(prompt, null);
        }
    };

    return (
        <div className="w-full max-w-xl space-y-6 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Describe the change</label>
                <Input
                    placeholder="e.g., 'Turn the cat into a robot'"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    disabled={isGenerating}
                />
            </div>

            <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Reference Image (Optional)</label>
                {!referenceImageUrl ? (
                    <ImageUploader
                        onImageUpload={handleReferenceUpload}
                        className="h-32"
                        label="Upload style reference"
                    />
                ) : (
                    <div className="relative h-32 w-full bg-gray-50 rounded-lg overflow-hidden border border-gray-200">
                        <Image
                            src={referenceImageUrl}
                            alt="Reference"
                            fill
                            className="object-contain"
                        />
                        <button
                            onClick={() => {
                                setReferenceImage(null);
                                setReferenceImageUrl(null);
                            }}
                            className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded hover:bg-red-600"
                            disabled={isGenerating}
                        >
                            Remove
                        </button>
                    </div>
                )}
            </div>

            <Button
                onClick={handleSubmit}
                disabled={!prompt || isGenerating}
                className="w-full"
            >
                {isGenerating ? "Generating..." : "Generate"}
            </Button>
        </div>
    );
}
