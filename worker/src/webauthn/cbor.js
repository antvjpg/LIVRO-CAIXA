/* Decoder CBOR mínimo para WebAuthn (attestationObject / COSE key).
   Suporta os tipos usados pelo WebAuthn: uint, nint, bstr, tstr, array, map,
   tag (ignora o valor da tag e devolve o conteúdo), simples false/true/null. */

function readUint(bytes, offset, additional, ai) {
  if (ai < 24) return { value: ai, offset };
  if (ai === 24) return { value: bytes[offset], offset: offset + 1 };
  if (ai === 25) return { value: (bytes[offset] << 8) | bytes[offset + 1], offset: offset + 2 };
  if (ai === 26) {
    const value = ((bytes[offset] << 24) >>> 0) + ((bytes[offset + 1] << 16) >>> 0) + ((bytes[offset + 2] << 8) >>> 0) + bytes[offset + 3];
    return { value, offset: offset + 4 };
  }
  if (ai === 27) {
    const hi = ((bytes[offset] << 24) >>> 0) + ((bytes[offset + 1] << 16) >>> 0) + ((bytes[offset + 2] << 8) >>> 0) + bytes[offset + 3];
    const lo = ((bytes[offset + 4] << 24) >>> 0) + ((bytes[offset + 5] << 16) >>> 0) + ((bytes[offset + 6] << 8) >>> 0) + bytes[offset + 7];
    const value = hi * 2 ** 32 + lo;
    if (!Number.isSafeInteger(value)) throw new Error("CBOR inteiro acima do limite seguro.");
    return { value, offset: offset + 8 };
  }
  throw new Error("CBOR: comprimento/valor não suportado.");
}

function decodeItem(bytes, offset) {
  if (offset >= bytes.length) throw new Error("CBOR: fim inesperado.");
  const initial = bytes[offset];
  const major = initial >> 5;
  const ai = initial & 0x1f;
  let pos = offset + 1;

  if (major === 0) { const r = readUint(bytes, pos, null, ai); return { value: r.value, offset: r.offset }; }
  if (major === 1) { const r = readUint(bytes, pos, null, ai); return { value: -1 - r.value, offset: r.offset }; }
  if (major === 2) {
    const len = readUint(bytes, pos, null, ai);
    const end = len.offset + len.value;
    if (end > bytes.length) throw new Error("CBOR: byte string truncada.");
    return { value: bytes.slice(len.offset, end), offset: end };
  }
  if (major === 3) {
    const len = readUint(bytes, pos, null, ai);
    const end = len.offset + len.value;
    if (end > bytes.length) throw new Error("CBOR: text string truncada.");
    return { value: new TextDecoder().decode(bytes.slice(len.offset, end)), offset: end };
  }
  if (major === 4) {
    const len = readUint(bytes, pos, null, ai);
    const arr = [];
    pos = len.offset;
    for (let i = 0; i < len.value; i += 1) { const item = decodeItem(bytes, pos); arr.push(item.value); pos = item.offset; }
    return { value: arr, offset: pos };
  }
  if (major === 5) {
    const len = readUint(bytes, pos, null, ai);
    const map = {};
    pos = len.offset;
    for (let i = 0; i < len.value; i += 1) {
      const key = decodeItem(bytes, pos);
      const val = decodeItem(bytes, key.offset);
      map[key.value] = val.value;
      pos = val.offset;
    }
    return { value: map, offset: pos };
  }
  if (major === 6) { // tag: ignora tag, retorna conteúdo
    const tag = readUint(bytes, pos, null, ai); // eslint-disable-line no-unused-vars
    const inner = decodeItem(bytes, tag.offset);
    return { value: inner.value, offset: inner.offset };
  }
  if (major === 7) {
    if (ai === 20) return { value: false, offset: pos };
    if (ai === 21) return { value: true, offset: pos };
    if (ai === 22) return { value: null, offset: pos };
    if (ai === 23) return { value: undefined, offset: pos };
    // float16/32/64 não necessários para WebAuthn; pular tamanho conhecido
    if (ai === 27) return { value: null, offset: pos + 8 };
    if (ai === 26) return { value: null, offset: pos + 4 };
    if (ai === 25) return { value: null, offset: pos + 2 };
    throw new Error("CBOR: tipo simples não suportado.");
  }
  throw new Error("CBOR: major type não suportado.");
}

export function decodeCbor(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const { value, offset } = decodeItem(bytes, 0);
  return { value, offset, bytes };
}
