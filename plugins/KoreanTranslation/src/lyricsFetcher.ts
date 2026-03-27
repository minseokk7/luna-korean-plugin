const MXM_API_KEY = "2015072301";
const MXM_BASE_URL = "https://apic-desktop.musixmatch.com/ws/1.1/";

export interface LyricsLine {
  text: string;
  translatedText?: string;
  time: number;
}

export const fetchKoreanLyrics = async (isrc: string): Promise<Record<string, string> | null> => {
  try {
    // 1. Get track ID from ISRC
    const trackRes = await fetch(`${MXM_BASE_URL}track.get?track_isrc=${isrc}&apikey=${MXM_API_KEY}`);
    const trackData = await trackRes.json();
    
    if (trackData.message.header.status_code !== 200) {
      console.warn("[KoreanTranslation] Musixmatch track not found for ISRC:", isrc);
      return null;
    }

    const trackId = trackData.message.body.track.track_id;

    // 2. Get translations for this track
    // Note: Musixmatch desktop API might use macro.subtitles.get or track.translations.get
    // We'll try to get the translated subtitle directly if possible
    const transRes = await fetch(`${MXM_BASE_URL}track.subtitle.translation.get?track_id=${trackId}&selected_language=ko&apikey=${MXM_API_KEY}`);
    const transData = await transRes.json();

    if (transData.message.header.status_code === 200) {
      const translation = transData.message.body.translation_list[0]?.translation?.subtitle_translated;
      if (translation) {
        // Parse the translated subtitle (usually LRC or MXM format)
        // For simplicity, we'll return the raw mapping or lines
        return parseLyrics(translation);
      }
    }
    
    return null;
  } catch (e) {
    console.error("[KoreanTranslation] Musixmatch fetch error:", e);
    return null;
  }
};

const parseLyrics = (raw: string): Record<string, string> => {
  const result: Record<string, string> = {};
  // Simple LRC parser logic here...
  // Usually looks like [00:12.34] Translated Text
  const lines = raw.split("\n");
  lines.forEach(line => {
    const match = line.match(/\[(\d+):(\d+\.\d+)\](.*)/);
    if (match) {
      const minutes = parseInt(match[1]);
      const seconds = parseFloat(match[2]);
      const time = Math.floor((minutes * 60 + seconds) * 1000); // ms
      result[time.toString()] = match[3].trim();
      // Also store by simplified time or raw text mapping if possible
    }
  });
  return result;
};
