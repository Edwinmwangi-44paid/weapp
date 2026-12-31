import { isSupabaseConfigured, supabase } from './supabase';

function fileToDataUrl(file: File): Promise<string> {//this file works to have data url    status
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function uploadMedia(//this where media files are uploaded from the app
  file: File,
  folder: 'avatars' | 'chat'
): Promise<string> {//this promise  string for promise and string
  if (isSupabaseConfigured && supabase) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${folder}/${Date.now()}-${safeName}`;
    const { error } = await supabase.storage.from('media').upload(path, file, {
      upsert: true,
    });
    if (!error) {//this not error and const data and supabase storage from media
      const { data } = supabase.storage.from('media').getPublicUrl(path);
      if (data?.publicUrl) return data.publicUrl;
    }
  }

  // Fallback to persistent Data URL (up to 5MB) so files/audio/images survive reloads
  if (file.size <= 5 * 1024 * 1024) {
    return fileToDataUrl(file);
  }

  return URL.createObjectURL(file);// creates url from the file
}

export function getMediaType(file: File): 'image' | 'video' | 'audio' | 'file' {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  return 'file';
}
