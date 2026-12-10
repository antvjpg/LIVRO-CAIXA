'use strict';

/* B6/C10 aprovado em 10/12/2026: nesta versão só artefatos estruturados
   derivados podem ser coletados/persistidos. Sem classificação de artefato,
   a decisão é fail-closed: JSON estruturado é o único formato reconhecido.
   Screenshots, traces, HTML/DOM, vídeo, binários, dumps e payloads brutos
   ficam desabilitados. */

const COLLECTABLE_MEDIA_TYPES = Object.freeze(['application/json']);
const DENIED_MEDIA_PATTERN = /^(?:image|video|audio|font)\/|html|xml|zip|gzip|octet-stream|trace|har|multipart/i;
const DENIED_NAME_PATTERN = /\.(?:png|jpe?g|webp|gif|bmp|svg|webm|mp4|mov|zip|gz|tar|trace|har|html?|mht|mhtml)$/i;

function normalizeMediaType(value) {
  return String(value || '').toLowerCase().split(';')[0].trim();
}

function isCollectableArtifact(artifact) {
  if (artifact === null || typeof artifact !== 'object' || Array.isArray(artifact)) return false;
  const mediaType = normalizeMediaType(artifact.contentType || artifact.mediaType);
  const name = String(artifact.name || artifact.path || '');
  if (DENIED_MEDIA_PATTERN.test(mediaType)) return false;
  if (DENIED_NAME_PATTERN.test(name)) return false;
  if (mediaType === 'application/json' || mediaType.endsWith('+json')) return true;
  return COLLECTABLE_MEDIA_TYPES.includes(mediaType);
}

module.exports = {
  COLLECTABLE_MEDIA_TYPES,
  DENIED_MEDIA_PATTERN,
  DENIED_NAME_PATTERN,
  normalizeMediaType,
  isCollectableArtifact,
};
