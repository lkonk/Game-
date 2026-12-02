#!/usr/bin/env python3
"""Joins rendered parts (hook + main) into one MP4 and lays the full narration under it.

Usage: python3 join.py <out.mp4> --audio <full_narration.mp3> <part1.mp4> <part2.mp4> [...]

The parts are concatenated video-only, and the audio track is taken from the full narration file,
so the voice is continuous across the cut (no gap or click where the parts meet).
"""
import argparse, subprocess

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('parts', nargs='+'); ap.add_argument('--audio', required=True)
a = ap.parse_args()
inputs = []
for p in a.parts: inputs += ['-i', p]
n = len(a.parts)
graph = ''.join(f'[{i}:v]' for i in range(n)) + f'concat=n={n}:v=1:a=0[v]'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-i', a.audio,
                '-filter_complex', graph, '-map', '[v]', '-map', f'{n}:a', '-af', 'apad', '-shortest',
                '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
                '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', a.out], check=True)
print('done:', a.out)
