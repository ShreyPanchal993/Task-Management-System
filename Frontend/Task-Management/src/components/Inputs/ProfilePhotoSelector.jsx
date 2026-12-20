import React, { useRef, useState, useEffect } from 'react';
import { LuUser, LuUpload, LuTrash } from "react-icons/lu";
import Avatar from '../Avatar';

const ProfilePhotoSelector = ({ setImage, existingImageUrl, onRemoveExisting }) => {
    const inputRef = useRef(null);
    const [localPreview, setLocalPreview] = useState(null);
    const [clearedExisting, setClearedExisting] = useState(false);
    const previewUrl = localPreview || (clearedExisting ? null : existingImageUrl || null);

    useEffect(() => {
        return () => {
            if (localPreview?.startsWith?.("blob:")) {
                URL.revokeObjectURL(localPreview);
            }
        };
    }, [localPreview]);

    const handleImageChange = (event) => {
        const file = event.target.files[0];
        if (file) {
            if (localPreview?.startsWith?.("blob:")) {
                URL.revokeObjectURL(localPreview);
            }

            setImage(file);
            setClearedExisting(false);
            onRemoveExisting?.(false);
            const preview = URL.createObjectURL(file);
            setLocalPreview(preview);
        }
    };

    const handleRemoveImage = () => {
        if (localPreview?.startsWith?.("blob:")) {
            URL.revokeObjectURL(localPreview);
        }

        setImage(null);
        setClearedExisting(true);
        onRemoveExisting?.(true);
        setLocalPreview(null);

        if (inputRef.current) {
            inputRef.current.value = "";
        }
    };

    const onChooseFile = () => {
        inputRef.current.click();
    };

    return <div className="flex justify-center mb-6">
        <input
            type="file"
            accept="image/*"
            ref={inputRef}
            onChange={handleImageChange}
            className="hidden"
        />

        {!previewUrl ? (
            <div className="w-20 h-20 flex items-center justify-center bg-blue-100/50 dark:bg-blue-950/40 border border-blue-200/50 dark:border-blue-800/50 rounded-full relative cursor-pointer">
                <LuUser className="text-4xl text-primary" />
                <button
                    type="button"
                    className="w-8 h-8 flex items-center justify-center bg-primary text-white rounded-full absolute -bottom-1 -right-1 cursor-pointer"
                    onClick={onChooseFile}
                >
                    <LuUpload />
                </button>
            </div>
        ) : (
            <div className="relative">
                <Avatar
                    src={previewUrl}
                    name="Profile Photo"
                    alt="profile photo"
                    className="w-20 h-20 rounded-full object-cover ring-2 ring-white/60 dark:ring-slate-700"
                    fallbackClassName="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100/50 dark:bg-blue-950/40 text-primary"
                />
                <button
                    type="button"
                    className="w-8 h-8 flex items-center justify-center bg-red-500 text-white rounded-full absolute -bottom-1 -right-1"
                    onClick={handleRemoveImage}
                >
                    <LuTrash />
                </button>
            </div>
        )}
    </div>
}

export default ProfilePhotoSelector
