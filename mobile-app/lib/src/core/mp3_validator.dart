/// MP3 validation (DESIGN_DOCUMENT §2.2). Mirrors browser-extension/src/core/mp3.ts.
const int maxMp3Bytes = 20 * 1024 * 1024;

sealed class Mp3Check {
  const Mp3Check();
}

class Mp3Valid extends Mp3Check {
  const Mp3Valid();
}

class Mp3Invalid extends Mp3Check {
  const Mp3Invalid(this.reason);
  final String reason;
}

/// True for an ID3v2 tag ("ID3") or an MPEG audio Layer III frame header.
bool hasMp3Signature(List<int> bytes) {
  if (bytes.length >= 3 && bytes[0] == 0x49 && bytes[1] == 0x44 && bytes[2] == 0x33) {
    return true;
  }
  if (bytes.length < 4) return false;
  final b1 = bytes[1];
  final b2 = bytes[2];
  final sync = bytes[0] == 0xFF && (b1 & 0xE0) == 0xE0;
  final version = (b1 >> 3) & 0x03; // 01 is reserved
  final layer = (b1 >> 1) & 0x03; // 01 = Layer III
  final bitrate = (b2 >> 4) & 0x0F; // 1111 is invalid
  final sampleRate = (b2 >> 2) & 0x03; // 11 is reserved
  return sync && version != 0x01 && layer == 0x01 && bitrate != 0x0F && sampleRate != 0x03;
}

/// [header] needs only the first few bytes of the file; [sizeInBytes] is its full size.
Mp3Check validateMp3({
  required String fileName,
  required List<int> header,
  required int sizeInBytes,
}) {
  if (!RegExp(r'\.mp3$', caseSensitive: false).hasMatch(fileName.trim())) {
    return const Mp3Invalid('Only .mp3 files are supported.');
  }
  if (sizeInBytes == 0) return const Mp3Invalid('The selected file is empty.');
  if (sizeInBytes > maxMp3Bytes) return const Mp3Invalid('The file is larger than 20 MB.');
  if (!hasMp3Signature(header)) {
    return const Mp3Invalid('The file is not a valid MP3 recording.');
  }
  return const Mp3Valid();
}
