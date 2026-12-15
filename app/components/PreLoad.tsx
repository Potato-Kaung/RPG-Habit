"use client";

import { useEffect } from "react";

const MONSTER_IMAGES = [
  "/images/monster/slim.png",
  "/images/monster/skeleton.png",
  "/images/monster/wolf.png",
  "/images/monster/knight.png",
  "/images/monster/dragon.png",
];

export default function PreLoad() {
  useEffect(() => {
    MONSTER_IMAGES.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  return null;
}