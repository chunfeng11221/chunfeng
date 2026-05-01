'use client';

import React, { useState, useRef, ChangeEvent } from 'react';
import { Upload, X, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImageUploadProps {
  onImagesChange: (files: File[]) => void;
  minImages?: number;
}

export function ImageUpload({ onImagesChange, minImages = 1 }: ImageUploadProps) {
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      
      // Filter for images only
      const validFiles = newFiles.filter(file => file.type.startsWith('image/'));
      
      if (validFiles.length !== newFiles.length) {
        setError('请只上传图片文件 (JPG/PNG)');
      } else {
        setError(null);
      }

      const updatedFiles = [...images, ...validFiles];
      setImages(updatedFiles);
      onImagesChange(updatedFiles);

      // Generate previews
      const newPreviews = validFiles.map(file => URL.createObjectURL(file));
      setPreviews(prev => [...prev, ...newPreviews]);
    }
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);
    onImagesChange(newImages);

    const newPreviews = [...previews];
    URL.revokeObjectURL(newPreviews[index]); // Cleanup
    newPreviews.splice(index, 1);
    setPreviews(newPreviews);
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full space-y-4">
      <div 
        onClick={triggerUpload}
        className={cn(
          "border-2 border-dashed border-gray-300 rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors",
          error ? "border-red-300 bg-red-50" : ""
        )}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileSelect} 
          className="hidden" 
          multiple 
          accept="image/*"
        />
        <Upload className="w-10 h-10 text-gray-400 mb-2" />
        <p className="text-gray-600 font-medium">点击上传朋友圈截图</p>
        <p className="text-sm text-gray-400 mt-1">支持 JPG, PNG (至少 {minImages} 张)</p>
      </div>

      {error && (
        <div className="flex items-center text-red-500 text-sm">
          <AlertCircle className="w-4 h-4 mr-1" />
          {error}
        </div>
      )}

      {previews.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {previews.map((preview, index) => (
            <div key={index} className="relative aspect-[9/16] group bg-gray-100 rounded-md overflow-hidden border border-gray-200">
              <img 
                src={preview} 
                alt={`Upload ${index + 1}`} 
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => removeImage(index)}
                className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="text-sm text-gray-500 text-center">
        已选择 {images.length} 张图片 {images.length < minImages && `(还差 ${minImages - images.length} 张)`}
      </div>
    </div>
  );
}
