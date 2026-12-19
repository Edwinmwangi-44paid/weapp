import { isSupabaseConfigured, supabase } from './supabase';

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

  return URL.createObjectURL(file);
}

export function getMediaType(file: File): 'image' | 'video' | 'file' {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  return 'file';
}
