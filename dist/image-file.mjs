const TYPES=new Set(['image/png','image/jpeg','image/webp','image/svg+xml']);
export function validImageFile(file){
  const type=String(file.type||'').toLowerCase().split(';')[0];
  return TYPES.has(type)||(['','application/octet-stream','image/jpg'].includes(type)&&/\.(png|jpe?g|webp|svg)$/i.test(file.name||''));
}
