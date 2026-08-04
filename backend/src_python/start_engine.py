#!/usr/bin/env python3
"""
Trident Agent MVP — Python Production Engine (thin entry point)

Implementation lives in the `engine/` package (main / ingest / ai_worker /
forward / webhook / alerts / prices / ws_client / utils).

Usage:
  python start_engine.py
"""

import asyncio
import os
import sys

# 兼容隔离/嵌入版 Python：手动将脚本所在目录加入 sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from engine.main import main

if __name__ == "__main__":
    asyncio.run(main())
