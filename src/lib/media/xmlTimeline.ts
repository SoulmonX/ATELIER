import type { TimeSegment } from './audioEngine';

interface PremiereXmlOptions {
  sequenceName: string;
  sourceFilename: string;
  fps: number;
  width: number;
  height: number;
  sourceDurationSec: number;
  keepSegments: TimeSegment[];
}

function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generatePremiereXml(options: PremiereXmlOptions): string {
  const {
    sequenceName,
    sourceFilename,
    fps,
    width,
    height,
    sourceDurationSec,
    keepSegments,
  } = options;

  const timebase = Math.round(fps);
  const sourceTotalFrames = Math.max(1, Math.round(sourceDurationSec * timebase));
  const safeSeq = escapeXml(sequenceName);
  const safeFile = escapeXml(sourceFilename);

  let timelineCursor = 0;
  const videoClips: string[] = [];
  const audioClips: string[] = [];

  keepSegments.forEach((seg, index) => {
    const inFrame = Math.max(0, Math.round(seg.start * timebase));
    const outFrame = Math.min(sourceTotalFrames, Math.round(seg.end * timebase));
    const clipLen = outFrame - inFrame;
    if (clipLen <= 0) return;

    const startFrame = timelineCursor;
    const endFrame = timelineCursor + clipLen;
    timelineCursor = endFrame;

    const fileBlock =
      index === 0
        ? `
            <file id="file-1">
              <name>${safeFile}</name>
              <pathurl>file://localhost/${encodeURIComponent(sourceFilename)}</pathurl>
              <rate>
                <timebase>${timebase}</timebase>
                <ntsc>FALSE</ntsc>
              </rate>
              <duration>${sourceTotalFrames}</duration>
              <media>
                <video>
                  <samplecharacteristics>
                    <width>${width}</width>
                    <height>${height}</height>
                  </samplecharacteristics>
                </video>
                <audio>
                  <samplecharacteristics>
                    <depth>16</depth>
                    <samplerate>48000</samplerate>
                  </samplecharacteristics>
                  <channelcount>2</channelcount>
                </audio>
              </media>
            </file>`
        : `
            <file id="file-1"/>`;

    videoClips.push(`
          <clipitem id="clipitem-v-${index + 1}">
            <name>${safeFile}</name>
            <duration>${sourceTotalFrames}</duration>
            <rate>
              <timebase>${timebase}</timebase>
              <ntsc>FALSE</ntsc>
            </rate>
            <start>${startFrame}</start>
            <end>${endFrame}</end>
            <in>${inFrame}</in>
            <out>${outFrame}</out>${fileBlock}
          </clipitem>`);

    audioClips.push(`
          <clipitem id="clipitem-a-${index + 1}">
            <name>${safeFile}</name>
            <duration>${sourceTotalFrames}</duration>
            <rate>
              <timebase>${timebase}</timebase>
              <ntsc>FALSE</ntsc>
            </rate>
            <start>${startFrame}</start>
            <end>${endFrame}</end>
            <in>${inFrame}</in>
            <out>${outFrame}</out>
            <file id="file-1"/>
            <sourcetrack>
              <mediatype>audio</mediatype>
              <trackindex>1</trackindex>
            </sourcetrack>
          </clipitem>`);
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="5">
  <sequence id="sequence-1">
    <name>${safeSeq}</name>
    <duration>${Math.max(1, timelineCursor)}</duration>
    <rate>
      <timebase>${timebase}</timebase>
      <ntsc>FALSE</ntsc>
    </rate>
    <media>
      <video>
        <format>
          <samplecharacteristics>
            <rate>
              <timebase>${timebase}</timebase>
              <ntsc>FALSE</ntsc>
            </rate>
            <width>${width}</width>
            <height>${height}</height>
          </samplecharacteristics>
        </format>
        <track>${videoClips.join('')}
        </track>
      </video>
      <audio>
        <track>${audioClips.join('')}
        </track>
      </audio>
    </media>
  </sequence>
</xmeml>
`;
}