"use client";

import { useState } from "react";
import { ImageUploader } from "@/components/ImageUploader";
import { InteractiveSegmenter } from "@/components/InteractiveSegmenter";
import { ModificationControls } from "@/components/ModificationControls";
import { Button, LoadingSpinner } from "@/components/ui";
import Image from "next/image";
import { ArrowLeft, Download, RefreshCw } from "lucide-react";

type Step = "UPLOAD" | "SEGMENT" | "MODIFY" | "RESULT";

export default function Home() {
  const [step, setStep] = useState<Step>("UPLOAD");
  const [originalImage, setOriginalImage] = useState<string | null>(null); // Base64 or URL
  const [maskImage, setMaskImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setOriginalImage(reader.result as string);
      setStep("SEGMENT");
    };
    reader.readAsDataURL(file);
  };

  const handleSegmentationComplete = (maskUrl: string) => {
    setMaskImage(maskUrl);
    setStep("MODIFY");
  };

  const handleGenerate = async (prompt: string, referenceImage: string | null) => {
    if (!originalImage || !maskImage) return;

    setIsGenerating(true);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: originalImage,
          mask: maskImage,
          // Enhance prompt to explicitly mention the mask
          prompt: `Look at the provided image and the mask. Modify the object inside the masked area to match this description: ${prompt}. Keep the rest of the image unchanged.`,
          reference_image: referenceImage,
        }),
      });

      const data = await response.json();
      console.log("Generation API Response:", JSON.stringify(data, null, 2));

      if (data.output) {
        // Nano Banana output is usually a list of URLs
        const result = Array.isArray(data.output) ? data.output[0] : data.output;

        if (typeof result === 'string' && result.length > 0) {
          setResultImage(result);
          setStep("RESULT");
        } else {
          console.error("Invalid result format:", result);
          alert("Generation failed. Invalid output format.");
        }
      } else {
        alert("Generation failed. No output received.");
      }
    } catch (error) {
      console.error("Generation error:", error);
      alert("Generation failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReset = () => {
    setStep("UPLOAD");
    setOriginalImage(null);
    setMaskImage(null);
    setResultImage(null);
  };

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
            Magic Editor
          </h1>
          <p className="mt-2 text-lg text-gray-600">
            Segment, Prompt, and Transform with AI
          </p>
        </div>

        {/* Progress Indicator (Optional) */}
        <div className="flex justify-center space-x-2 text-sm font-medium text-gray-400">
          <span className={step === "UPLOAD" ? "text-blue-600" : ""}>Upload</span>
          <span>&rarr;</span>
          <span className={step === "SEGMENT" ? "text-blue-600" : ""}>Segment</span>
          <span>&rarr;</span>
          <span className={step === "MODIFY" ? "text-blue-600" : ""}>Modify</span>
          <span>&rarr;</span>
          <span className={step === "RESULT" ? "text-blue-600" : ""}>Result</span>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-xl min-h-[400px] flex flex-col items-center justify-center transition-all">
          {step === "UPLOAD" && (
            <div className="w-full max-w-xl">
              <ImageUploader onImageUpload={handleImageUpload} />
            </div>
          )}

          {step === "SEGMENT" && originalImage && (
            <div className="w-full flex flex-col items-center space-y-4">
              <div className="w-full flex justify-start">
                <Button variant="outline" onClick={() => setStep("UPLOAD")} size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" /> Back
                </Button>
              </div>
              <InteractiveSegmenter
                imageUrl={originalImage}
                onSegmentationComplete={handleSegmentationComplete}
              />
            </div>
          )}

          {step === "MODIFY" && originalImage && maskImage && (
            <div className="w-full flex flex-col items-center space-y-6">
              <div className="w-full flex justify-start">
                <Button variant="outline" onClick={() => setStep("SEGMENT")} size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" /> Back
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
                  <Image src={originalImage} alt="Original" fill className="object-contain" />
                  <div className="absolute inset-0 opacity-50">
                    <Image src={maskImage} alt="Mask" fill className="object-contain" unoptimized />
                  </div>
                </div>
                <div className="flex items-center justify-center">
                  <ModificationControls onGenerate={handleGenerate} isGenerating={isGenerating} />
                </div>
              </div>
            </div>
          )}

          {step === "RESULT" && resultImage && (
            <div className="w-full flex flex-col items-center space-y-6">
              <div className="relative w-full max-w-2xl aspect-square md:aspect-video bg-gray-100 rounded-lg overflow-hidden shadow-inner">
                <Image
                  src={resultImage}
                  alt="Result"
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>

              <div className="flex space-x-4">
                <Button onClick={handleReset} variant="outline">
                  <RefreshCw className="w-4 h-4 mr-2" /> Start Over
                </Button>
                <a href={resultImage} download="magic-edit.png" target="_blank" rel="noopener noreferrer">
                  <Button>
                    <Download className="w-4 h-4 mr-2" /> Download
                  </Button>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
