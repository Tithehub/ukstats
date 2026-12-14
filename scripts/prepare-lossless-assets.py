"""Prepare lossless PNG candidates; never modify tracked source images."""
import hashlib
import json
import struct
import zlib
from pathlib import Path

SIGNATURE = b"\x89PNG\r\n\x1a\n"
SOURCES = [
    "src/assets/stream/orbit-presenter-closed-clean.png",
    "src/assets/stream/orbit-presenter-open-clean.png",
]
OUT = Path("/tmp/ukstats-asset-candidates")


def chunks(data):
    if not data.startswith(SIGNATURE):
        raise ValueError("Not a PNG")
    pos = len(SIGNATURE)
    result = []
    while pos < len(data):
        n = struct.unpack_from(">I", data, pos)[0]
        end = pos + n + 12
        if end > len(data):
            raise ValueError("Truncated PNG chunk")
        tag = data[pos + 4 : pos + 8]
        payload = data[pos + 8 : end - 4]
        crc = struct.unpack_from(">I", data, end - 4)[0]
        if zlib.crc32(tag + payload) != crc:
            raise ValueError("PNG checksum mismatch")
        result.append((tag, payload))
        pos = end
        if tag == b"IEND":
            if pos != len(data):
                raise ValueError("Unexpected trailing PNG bytes")
            break
    if not result or result[-1][0] != b"IEND":
        raise ValueError("Missing PNG end")
    return result


def pack(tag, payload):
    return struct.pack(">I", len(payload)) + tag + payload + struct.pack(
        ">I", zlib.crc32(tag + payload)
    )


def optimize(data):
    original = chunks(data)
    if any(tag == b"acTL" for tag, _ in original):
        raise ValueError("Animated PNG is outside the scope of this optimizer")
    raw = zlib.decompress(b"".join(p for t, p in original if t == b"IDAT"))
    best = data
    for strategy in (zlib.Z_DEFAULT_STRATEGY, zlib.Z_FILTERED, zlib.Z_RLE):
        compressor = zlib.compressobj(9, zlib.DEFLATED, 15, 9, strategy)
        compressed = compressor.compress(raw) + compressor.flush()
        result = [SIGNATURE]
        emitted = False
        for tag, payload in original:
            if tag == b"IDAT":
                if not emitted:
                    result.append(pack(tag, compressed))
                    emitted = True
            else:
                result.append(pack(tag, payload))
        candidate = b"".join(result)
        if len(candidate) < len(best):
            best = candidate
    verified = chunks(best)
    assert [(t, p) for t, p in original if t != b"IDAT"] == [
        (t, p) for t, p in verified if t != b"IDAT"
    ], "PNG metadata changed"
    assert raw == zlib.decompress(
        b"".join(p for t, p in verified if t == b"IDAT")
    ), "Filtered pixel bytes changed"
    return best, hashlib.sha256(raw).hexdigest()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rows = []
    for source in SOURCES:
        path = Path(source)
        before = path.read_bytes()
        after, digest = optimize(before)
        row = {
            "path": source,
            "before_bytes": len(before),
            "after_bytes": len(after),
            "saved_bytes": len(before) - len(after),
            "filtered_pixel_sha256": digest,
            "metadata_identical": True,
            "original_sha256": hashlib.sha256(before).hexdigest(),
            "candidate_sha256": hashlib.sha256(after).hexdigest(),
        }
        if len(after) < len(before):
            dest = OUT / path
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(after)
        rows.append(row)
        print(json.dumps(row), flush=True)
    (OUT / "report.json").write_text(json.dumps(rows, indent=2) + "\n")


if __name__ == "__main__":
    main()
