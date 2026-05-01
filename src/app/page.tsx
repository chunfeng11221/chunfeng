'use client';

import { useState } from 'react';
import { ImageUpload } from '@/components/image-upload';
import { Sparkles, Heart, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Home() {
  const [images, setImages] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 1024;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.onerror = (error) => reject(error);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleAnalyze = async () => {
    if (images.length < 1) return;
    
    setLoading(true);
    setResult(null);

    try {
      // Compress and convert images to Base64
      const base64Images = await Promise.all(images.map(compressImage));

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ images: base64Images }),
      });

      if (!response.ok) {
        const contentType = response.headers.get('content-type') || '';
        let serverMessage = '';
        if (contentType.includes('application/json')) {
          try {
            const errorData = await response.json();
            serverMessage =
              errorData?.error ||
              errorData?.message ||
              (typeof errorData === 'string' ? errorData : '');
          } catch {
            serverMessage = '';
          }
        } else {
          try {
            serverMessage = (await response.text()).trim();
          } catch {
            serverMessage = '';
          }
        }

        const message = serverMessage
          ? `分析失败（HTTP ${response.status}）：${serverMessage}`
          : `分析失败（HTTP ${response.status}）`;
        throw new Error(message);
      }

      const data = await response.json();
      setResult(data.result);
    } catch (error) {
      console.error('Error analyzing:', error);
      const message = error instanceof Error ? error.message : '分析过程中出现错误，请重试';
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-pink-50 to-white">
      <div className={cn(
        "mx-auto px-4 py-8 sm:py-12 transition-all duration-700 ease-in-out",
        result ? "max-w-6xl" : "max-w-md"
      )}>
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-pink-100 rounded-full mb-4">
            <Heart className="w-8 h-8 text-pink-500 fill-current" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">朋友圈分析师</h1>
          <p className="text-gray-600">上传 1 张以上 TA 的朋友圈截图，AI 帮你深度分析。</p>
        </div>

        <div className="flex flex-col md:flex-row gap-8 items-start">
          <div className={cn(
            "bg-white rounded-2xl shadow-xl p-6 transition-all duration-700",
            result ? "w-full md:w-1/3" : "w-full"
          )}>
            <ImageUpload onImagesChange={setImages} minImages={1} />
            
            <button
              onClick={handleAnalyze}
              disabled={images.length < 1 || loading}
              className={cn(
                "w-full mt-6 py-3 px-4 rounded-xl font-semibold flex items-center justify-center transition-all",
                images.length >= 1 && !loading
                  ? "bg-pink-500 text-white hover:bg-pink-600 shadow-lg shadow-pink-200"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed"
              )}
            >
              {loading ? (
                <>
                  <Sparkles className="w-5 h-5 mr-2 animate-spin" />
                  正在深度思考中...
                </>
              ) : (
                <>
                  生成追求攻略
                  <ArrowRight className="w-5 h-5 ml-2" />
                </>
              )}
            </button>
          </div>

          {/* Result Section - Slides in from right */}
          {result && (
            <div className="w-full md:w-2/3 bg-white rounded-2xl shadow-xl p-6 animate-fade-in-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                <Sparkles className="w-5 h-5 text-yellow-500 mr-2" />
                深度分析报告
              </h2>
              <div className="whitespace-pre-wrap leading-relaxed text-gray-700">
                {result}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
