// Let the browser choose the H.264 level for the actual canvas dimensions.
export function videoEncodings(width,height,isSupported,preferred='mp4'){
  const candidates=preferred==='webm'||width%2||height%2
    ?['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']
    :['video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
  return candidates.filter(isSupported).map(mimeType=>({mimeType,extension:mimeType.startsWith('video/mp4')?'mp4':'webm'}));
}
export function videoEncoding(width,height,isSupported,preferred='mp4'){return videoEncodings(width,height,isSupported,preferred)[0]||null}
