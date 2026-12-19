import { isSupabaseConfigured, supabase } from './supabase';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function uploadMedia(
  file: File,
  folder: 'avatars' | 'chat'
): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${folder}/${Date.now()}-${safeName}`;
    const { error } = await supabase.storage.from('media').upload(path, file, {
      upsert: true,
    });
    if (!error) {
      const { data } = supabase.storage.from('media').getPublicUrl(path);
      if (data?.publicUrl) return data.publicUrl;
    }
  }

  // Fallback to persistent Data URL for images so avatars survive page reloads
  if (file.type.startsWith('image/') && file.size <= 2 * 1024 * 1024) {
    return fileToDataUrl(file);
  }

  return URL.createObjectURL(file);
}

export function getMediaType(file: File): 'image' | 'video' | 'audio' | 'file' {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  return 'file';
}
