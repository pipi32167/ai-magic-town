"use client";

import { useEffect, useRef } from "react";
import * as PIXI from "pixi.js";
import { AgentState, MapData, WorldState } from "@/types";
import { TILESET_COLS, MAGE_COLS } from "@/data/map";

interface GameCanvasProps {
  mapData: MapData;
  world: WorldState;
  selectedAgentId: string | null;
  onSelectAgent: (id: string | null) => void;
  followAgentId?: string | null;
}

const MAGE_FIRSTGID = 10001;

export default function GameCanvas({
  mapData,
  world,
  selectedAgentId,
  onSelectAgent,
  followAgentId,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const mapContainerRef = useRef<PIXI.Container | null>(null);
  const agentContainersRef = useRef<
    Record<
      string,
      {
        container: PIXI.Container;
        sprite: PIXI.AnimatedSprite;
        shadow: PIXI.Graphics;
        nameText: PIXI.Text;
        lastX: number;
        lastY: number;
        direction: "down" | "left" | "right" | "up";
      }
    >
  >({});
  const bubbleContainersRef = useRef<Record<string, PIXI.Container>>({});
  const selectionGraphicsRef = useRef<PIXI.Graphics | null>(null);
  const textureCacheRef = useRef<Record<string, PIXI.Texture>>({});
  const monsterContainersRef = useRef<
    Record<string, { container: PIXI.Container; hpBar: PIXI.Graphics; nameText: PIXI.Text }>
  >({});
  const resourceContainersRef = useRef<Record<string, { container: PIXI.Container; glow: PIXI.Graphics }>>({});

  // Camera & minimap
  const cameraRef = useRef({ x: 0, y: 0 });
  const targetCameraRef = useRef<{ x: number; y: number } | null>(null);
  const minimapContainerRef = useRef<PIXI.Container | null>(null);
  const minimapViewportRef = useRef<PIXI.Graphics | null>(null);
  const minimapDotsRef = useRef<PIXI.Container | null>(null);
  const isDraggingMapRef = useRef(false);
  const justDraggedRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const dragCameraStartRef = useRef({ x: 0, y: 0 });
  const isDraggingMinimapRef = useRef(false);
  const mapScaleRef = useRef(1.6);
  const bgSpritesRef = useRef<PIXI.Sprite[]>([]);
  const decoSpritesRef = useRef<{ sprite: PIXI.Sprite; x: number; y: number }[]>([]);

  const selectedAgentIdRef = useRef(selectedAgentId);
  const agentsRef = useRef(world.agents);

  useEffect(() => {
    selectedAgentIdRef.current = selectedAgentId;
  }, [selectedAgentId]);

  useEffect(() => {
    agentsRef.current = world.agents;
  }, [world.agents]);

  useEffect(() => {
    let mounted = true;
    const minimapScale = 0.15;

    const init = async () => {
      if (!containerRef.current) return;

      PIXI.Assets.add({ alias: "tileset", src: "/assets/rpg-tileset.png" });
      PIXI.Assets.add({ alias: "magecity", src: "/assets/magecity.png" });
      PIXI.Assets.add({ alias: "folk", src: "/assets/32x32folk.png" });

      const [tilesetTexture, magecityTexture, folkTexture] = await Promise.all([
        PIXI.Assets.load<PIXI.Texture>("tileset"),
        PIXI.Assets.load<PIXI.Texture>("magecity"),
        PIXI.Assets.load<PIXI.Texture>("folk"),
      ]);

      if (!mounted) return;

      const tileSize = mapData.tileSize;

      // Build texture cache for both tilesets
      const rpgUnique = new Set<number>();
      const mageUnique = new Set<number>();

      for (const row of mapData.layers.bgtiles) {
        for (const id of row) {
          if (id >= MAGE_FIRSTGID) mageUnique.add(id);
          else if (id > 0) rpgUnique.add(id);
        }
      }
      for (const row of mapData.layers.deco) {
        for (const rawId of row) {
          const baseId = rawId & 0x1fffffff;
          if (baseId >= MAGE_FIRSTGID) mageUnique.add(baseId);
          else if (baseId > 0) rpgUnique.add(baseId);
        }
      }

      for (const id of rpgUnique) {
        const zeroBased = id - 1;
        const tx = zeroBased % TILESET_COLS;
        const ty = Math.floor(zeroBased / TILESET_COLS);
        const rect = new PIXI.Rectangle(tx * tileSize, ty * tileSize, tileSize, tileSize);
        const tex = new PIXI.Texture({ source: tilesetTexture.source, frame: rect });
        textureCacheRef.current[`rpg-${id}`] = tex;
      }

      for (const id of mageUnique) {
        const mageId = id - MAGE_FIRSTGID;
        const tx = mageId % MAGE_COLS;
        const ty = Math.floor(mageId / MAGE_COLS);
        const rect = new PIXI.Rectangle(tx * tileSize, ty * tileSize, tileSize, tileSize);
        const tex = new PIXI.Texture({ source: magecityTexture.source, frame: rect });
        textureCacheRef.current[`mage-${id}`] = tex;
      }

      for (const agent of world.agents) {
        const ss = agent.spritesheetData;
        const dirs: ("down" | "left" | "right" | "up")[] = ["down", "left", "right", "up"];
        for (const dir of dirs) {
          const frames = ss.animations[dir];
          frames.forEach((frame, idx) => {
            const rect = new PIXI.Rectangle(
              frame.x * ss.frameWidth,
              frame.y * ss.frameHeight,
              ss.frameWidth,
              ss.frameHeight
            );
            const tex = new PIXI.Texture({ source: folkTexture.source, frame: rect });
            textureCacheRef.current[`${agent.id}-${dir}-${idx}`] = tex;
          });
        }
      }

      const app = new PIXI.Application();
      await app.init({
        resizeTo: containerRef.current,
        backgroundColor: 0x0b0f19,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });
      if (!mounted) {
        app.destroy(true, { children: true, texture: true });
        return;
      }
      containerRef.current.appendChild(app.canvas as HTMLCanvasElement);
      appRef.current = app;

      const mapContainer = new PIXI.Container();
      mapContainer.sortableChildren = true;
      mapContainerRef.current = mapContainer;
      app.stage.addChild(mapContainer);

      // Helper to get texture key
      function getTexKey(id: number): string | null {
        if (id >= MAGE_FIRSTGID) return `mage-${id}`;
        if (id > 0) return `rpg-${id}`;
        return null;
      }

      // Create bg tile sprites
      const totalTiles = mapData.width * mapData.height;
      bgSpritesRef.current = new Array(totalTiles);
      for (let y = 0; y < mapData.height; y++) {
        for (let x = 0; x < mapData.width; x++) {
          const tile = mapData.layers.bgtiles[y][x];
          const key = getTexKey(tile);
          const sprite = new PIXI.Sprite(key ? textureCacheRef.current[key] : undefined);
          sprite.anchor.set(0.5);
          sprite.x = x * tileSize + tileSize / 2;
          sprite.y = y * tileSize + tileSize / 2;
          sprite.zIndex = -1;
          sprite.visible = true;
          mapContainer.addChild(sprite);
          bgSpritesRef.current[y * mapData.width + x] = sprite;
        }
      }

      // Create deco tile sprites
      const FLIP_H = 0x80000000;
      const FLIP_V = 0x40000000;
      decoSpritesRef.current = [];
      for (let y = 0; y < mapData.height; y++) {
        for (let x = 0; x < mapData.width; x++) {
          const rawId = mapData.layers.deco[y][x];
          const baseId = rawId & 0x1fffffff;
          const key = getTexKey(baseId);
          if (key) {
            const sprite = new PIXI.Sprite(textureCacheRef.current[key]);
            sprite.anchor.set(0.5);
            sprite.x = x * tileSize + tileSize / 2;
            sprite.y = y * tileSize + tileSize / 2;
            if (rawId & FLIP_H) sprite.scale.x = -1;
            if (rawId & FLIP_V) sprite.scale.y = -1;
            sprite.zIndex = -1;
            sprite.visible = true;
            mapContainer.addChild(sprite);
            decoSpritesRef.current.push({ sprite, x, y });
          }
        }
      }

      // Zone labels
      for (const zone of mapData.zones) {
        const text = new PIXI.Text({
          text: zone.name,
          style: {
            fontFamily: "Arial",
            fontSize: 12,
            fill: 0xffffff,
          },
        });
        text.alpha = 0.35;
        text.x = zone.x * tileSize + 6;
        text.y = zone.y * tileSize + 4;
        mapContainer.addChild(text);
      }

      // Main map is not draggable; use minimap for panning

      // Selection indicator
      const selectionGfx = new PIXI.Graphics();
      mapContainer.addChild(selectionGfx);
      selectionGraphicsRef.current = selectionGfx;

      // Minimap
      const minimapWidth = mapData.width * tileSize * minimapScale;
      const minimapHeight = mapData.height * tileSize * minimapScale;

      const minimapContainer = new PIXI.Container();
      minimapContainerRef.current = minimapContainer;

      const minimapBg = new PIXI.Graphics();
      minimapBg.beginFill(0x000000, 0.6);
      minimapBg.drawRoundedRect(-6, -6, minimapWidth + 12, minimapHeight + 12, 8);
      minimapBg.endFill();
      minimapContainer.addChild(minimapBg);

      const minimapMap = new PIXI.Container();
      minimapMap.scale.set(minimapScale);
      minimapContainer.addChild(minimapMap);

      const minimapGrassTex = textureCacheRef.current["rpg-1"];
      const minimapPathTex = textureCacheRef.current["rpg-8201"];
      const minimapWaterTex = textureCacheRef.current["rpg-512"];
      const minimapWallTex = textureCacheRef.current["mage-10705"] || textureCacheRef.current["rpg-1"];

      for (let y = 0; y < mapData.height; y++) {
        for (let x = 0; x < mapData.width; x++) {
          const tile = mapData.layers.bgtiles[y][x];
          const blocked = mapData.layers.objmap[y][x] === 1;
          const hasBuilding = mapData.layers.deco[y][x] >= MAGE_FIRSTGID;
          let tex = minimapGrassTex;
          if (tile >= 512 && tile <= 615) tex = minimapWaterTex;
          else if (tile >= 8201) tex = minimapPathTex;

          if (blocked && hasBuilding) tex = minimapWallTex;

          const sprite = new PIXI.Sprite(tex);
          sprite.x = x * tileSize;
          sprite.y = y * tileSize;
          minimapMap.addChild(sprite);
        }
      }

      const viewportGfx = new PIXI.Graphics();
      minimapViewportRef.current = viewportGfx;
      minimapContainer.addChild(viewportGfx);

      const minimapDots = new PIXI.Container();
      minimapDotsRef.current = minimapDots;
      minimapContainer.addChild(minimapDots);

      minimapContainer.eventMode = "static";
      minimapContainer.cursor = "pointer";

      function minimapPosToCamera(localPos: { x: number; y: number }) {
        const unscaledW = mapData.width * tileSize;
        const unscaledH = mapData.height * tileSize;
        const mapX = (localPos.x / minimapWidth) * unscaledW;
        const mapY = (localPos.y / minimapHeight) * unscaledH;
        const vw = app.screen.width / mapScaleRef.current;
        const vh = app.screen.height / mapScaleRef.current;
        return {
          x: mapX - vw / 2,
          y: mapY - vh / 2,
        };
      }

      minimapContainer.on("pointerdown", (e) => {
        isDraggingMinimapRef.current = true;
        const local = minimapContainer.toLocal(e.global);
        const target = minimapPosToCamera(local);
        targetCameraRef.current = clampCamera(target.x, target.y);
      });

      app.stage.eventMode = "static";
      app.stage.on("pointermove", () => {
        const px = app.renderer.events.pointer.x;
        const py = app.renderer.events.pointer.y;
        if (isDraggingMinimapRef.current) {
          const local = minimapContainer.toLocal({ x: px, y: py });
          const target = minimapPosToCamera(local);
          targetCameraRef.current = clampCamera(target.x, target.y);
        }
      });

      app.stage.on("pointerup", () => {
        if (isDraggingMinimapRef.current) {
          justDraggedRef.current = true;
          setTimeout(() => {
            justDraggedRef.current = false;
          }, 60);
        }
        isDraggingMinimapRef.current = false;
      });
      app.stage.on("pointerupoutside", () => {
        isDraggingMinimapRef.current = false;
      });

      app.stage.addChild(minimapContainer);

      app.stage.on("pointertap", (e) => {
        const px = e.global.x;
        const py = e.global.y;
        // Ignore clicks inside the minimap area
        if (
          px >= minimapContainer.x &&
          px <= minimapContainer.x + minimapWidth + 12 &&
          py >= minimapContainer.y &&
          py <= minimapContainer.y + minimapHeight + 12
        ) {
          return;
        }
        const worldX = px / mapScaleRef.current + cameraRef.current.x;
        const worldY = py / mapScaleRef.current + cameraRef.current.y;
        const vw = app.screen.width / mapScaleRef.current;
        const vh = app.screen.height / mapScaleRef.current;
        targetCameraRef.current = clampCamera(worldX - vw / 2, worldY - vh / 2);
      });

      function clampCamera(cx: number, cy: number) {
        const unscaledW = mapData.width * tileSize;
        const unscaledH = mapData.height * tileSize;
        const maxX = Math.max(0, unscaledW - app.screen.width / mapScaleRef.current);
        const maxY = Math.max(0, unscaledH - app.screen.height / mapScaleRef.current);
        return {
          x: Math.max(0, Math.min(cx, maxX)),
          y: Math.max(0, Math.min(cy, maxY)),
        };
      }

      function updateMapPosition() {
        mapContainer.scale.set(mapScaleRef.current);
        mapContainer.x = -cameraRef.current.x * mapScaleRef.current;
        mapContainer.y = -cameraRef.current.y * mapScaleRef.current;
      }

      function updateMinimapViewport() {
        const vw = Math.min((app.screen.width / mapScaleRef.current) * minimapScale, minimapWidth);
        const vh = Math.min((app.screen.height / mapScaleRef.current) * minimapScale, minimapHeight);
        const vx = cameraRef.current.x * minimapScale;
        const vy = cameraRef.current.y * minimapScale;
        const gfx = minimapViewportRef.current;
        if (gfx) {
          gfx.clear();
          gfx.beginFill(0xfacc15, 0.15);
          gfx.lineStyle(2, 0xfacc15, 0.9);
          gfx.drawRoundedRect(vx, vy, vw, vh, 4);
          gfx.endFill();
        }
      }

      // Camera lerp ticker
      app.ticker.add(() => {
        const dt = app.ticker.deltaMS / 1000;
        const speed = 4; // lerp speed

        if (targetCameraRef.current) {
          cameraRef.current.x += (targetCameraRef.current.x - cameraRef.current.x) * Math.min(speed * dt, 1);
          cameraRef.current.y += (targetCameraRef.current.y - cameraRef.current.y) * Math.min(speed * dt, 1);
          if (
            Math.abs(targetCameraRef.current.x - cameraRef.current.x) < 0.5 &&
            Math.abs(targetCameraRef.current.y - cameraRef.current.y) < 0.5
          ) {
            cameraRef.current = { ...targetCameraRef.current };
            targetCameraRef.current = null;
          }
          updateMapPosition();
          updateMinimapViewport();
        }
      });

      // Selection pulse ticker
      let pulseTime = 0;
      app.ticker.add(() => {
        pulseTime += app.ticker.deltaMS * 0.003;
        const selGfx = selectionGraphicsRef.current;
        if (!selGfx) return;
        selGfx.clear();
        if (selectedAgentIdRef.current) {
          const agent = agentsRef.current.find((a) => a.id === selectedAgentIdRef.current);
          if (agent) {
            const ax = agent.x * mapData.tileSize + mapData.tileSize / 2;
            const ay = agent.y * mapData.tileSize + mapData.tileSize / 2;
            const innerR = 18 + Math.sin(pulseTime) * 2;
            const outerR = 26 + Math.sin(pulseTime - 1) * 4;
            const outerAlpha = 0.3 + Math.sin(pulseTime - 1) * 0.15;
            selGfx.lineStyle(2, 0xfacc15, 0.95);
            selGfx.drawCircle(ax, ay, innerR);
            selGfx.lineStyle(2, 0xfacc15, outerAlpha);
            selGfx.drawCircle(ax, ay, outerR);
          }
        }
      });

      function computeMapScale() {
        return Math.min(Math.max(window.innerWidth / 1280, 0.75), 1.1) * 3;
      }

      function centerOnWorld() {
        const s = mapScaleRef.current;
        const cx = (mapData.width * tileSize) / 2 - app.screen.width / s / 2;
        const cy = (mapData.height * tileSize) / 2 - app.screen.height / s / 2;
        targetCameraRef.current = clampCamera(cx, cy);
      }

      const resize = () => {
        mapScaleRef.current = computeMapScale();
        minimapContainer.x = app.screen.width - minimapWidth - 20;
        minimapContainer.y = 20;
        cameraRef.current = clampCamera(cameraRef.current.x, cameraRef.current.y);
        if (targetCameraRef.current) {
          targetCameraRef.current = clampCamera(targetCameraRef.current.x, targetCameraRef.current.y);
        }
        // If camera got stuck at top-left due to previous tiny screen size, re-center
        if (!targetCameraRef.current && cameraRef.current.x < 1 && cameraRef.current.y < 1) {
          centerOnWorld();
        }
        updateMapPosition();
        updateMinimapViewport();
      };

      // Initial center
      mapScaleRef.current = computeMapScale();
      cameraRef.current = { x: 0, y: 0 };
      resize();
      centerOnWorld();
      window.addEventListener("resize", resize);

      const cleanup = () => {
        window.removeEventListener("resize", resize);
        app.destroy(true, { children: true, texture: true });
        appRef.current = null;
        mapContainerRef.current = null;
        minimapContainerRef.current = null;
        minimapViewportRef.current = null;
        minimapDotsRef.current = null;
        agentContainersRef.current = {};
        bubbleContainersRef.current = {};
        monsterContainersRef.current = {};
        resourceContainersRef.current = {};
        textureCacheRef.current = {};
        bgSpritesRef.current = [];
        decoSpritesRef.current = [];
      };

      (init as any).cleanup = cleanup;
    };

    init();

    return () => {
      mounted = false;
      if ((init as any).cleanup) {
        (init as any).cleanup();
      }
    };
  }, [mapData]);

  // Auto-center on selected agent (or world center when deselected)
  useEffect(() => {
    if (isDraggingMinimapRef.current) return;
    const app = appRef.current;
    if (!app) return;
    const tileSize = mapData.tileSize;
    const mapScale = mapScaleRef.current;
    const vw = app.screen.width / mapScale;
    const vh = app.screen.height / mapScale;
    let tx = (mapData.width * tileSize) / 2 - vw / 2;
    let ty = (mapData.height * tileSize) / 2 - vh / 2;
    if (selectedAgentId) {
      const agent = world.agents.find((a) => a.id === selectedAgentId);
      if (agent) {
        tx = agent.x * tileSize + tileSize / 2 - vw / 2;
        ty = agent.y * tileSize + tileSize / 2 - vh / 2;
      }
    }
    const maxX = Math.max(0, mapData.width * tileSize - vw);
    const maxY = Math.max(0, mapData.height * tileSize - vh);
    targetCameraRef.current = {
      x: Math.max(0, Math.min(tx, maxX)),
      y: Math.max(0, Math.min(ty, maxY)),
    };
  }, [selectedAgentId, world.agents, mapData.tileSize, mapData.width, mapData.height]);

  // Handle followAgentId camera targeting
  useEffect(() => {
    if (!followAgentId || !mapContainerRef.current) return;
    const agent = world.agents.find((a) => a.id === followAgentId);
    if (!agent) return;
    const tileSize = mapData.tileSize;
    const mapScale = mapScaleRef.current;
    const app = appRef.current;
    const vw = (app?.screen.width || 0) / mapScale;
    const vh = (app?.screen.height || 0) / mapScale;
    const tx = agent.x * tileSize + tileSize / 2 - vw / 2;
    const ty = agent.y * tileSize + tileSize / 2 - vh / 2;
    const maxX = Math.max(0, mapData.width * tileSize - vw);
    const maxY = Math.max(0, mapData.height * tileSize - vh);
    targetCameraRef.current = {
      x: Math.max(0, Math.min(tx, maxX)),
      y: Math.max(0, Math.min(ty, maxY)),
    };
  }, [followAgentId, world.agents, mapData.tileSize, mapData.width, mapData.height]);

  // Sync agents with Pixi containers
  useEffect(() => {
    const app = appRef.current;
    const mapContainer = mapContainerRef.current;
    const minimapDots = minimapDotsRef.current;
    if (!app || !mapContainer) return;

    for (const agent of world.agents) {
      if (!agentContainersRef.current[agent.id]) {
        const container = new PIXI.Container();
        container.eventMode = "static";
        container.cursor = "pointer";
        container.on("pointerdown", (e) => {
          e.stopPropagation();
          onSelectAgent(agent.id);
        });

        // Shadow
        const shadow = new PIXI.Graphics();
        shadow.beginFill(0x000000, 0.25);
        shadow.drawEllipse(0, 0, 10, 4);
        shadow.endFill();
        shadow.y = 14;
        container.addChild(shadow);

        const downTextures = agent.spritesheetData.animations.down.map(
          (_, i) => textureCacheRef.current[`${agent.id}-down-${i}`]
        );
        const sprite = new PIXI.AnimatedSprite(downTextures);
        sprite.anchor.set(0.5, 0.5);
        sprite.animationSpeed = 0.1;
        sprite.scale.set(1);
        if (agent.house === "幽灵") {
          sprite.alpha = 0.65;
        }
        container.addChild(sprite);

        const nameText = new PIXI.Text(agent.name, {
          fontFamily: "Arial",
          fontSize: 12,
          fill: 0xffffff,
          stroke: {
            width: 3,
            color: 0x000000,
          },
          dropShadow: {
            angle: Math.PI / 4,
            color: 0x000000,
            distance: 2,
            blur: 3,
            alpha: 0.9,
          },
        });
        nameText.anchor.set(0.5, 1);
        nameText.y = -22;
        container.addChild(nameText);

        mapContainer.addChild(container);
        agentContainersRef.current[agent.id] = {
          container,
          sprite,
          shadow,
          nameText,
          lastX: agent.x,
          lastY: agent.y,
          direction: "down",
        };
      }

      const entry = agentContainersRef.current[agent.id];
      const { container, sprite, shadow, lastX, lastY } = entry;

      container.x = agent.x * mapData.tileSize + mapData.tileSize / 2;
      container.y = agent.y * mapData.tileSize + mapData.tileSize / 2;
      container.zIndex = agent.y;

      const dx = agent.x - lastX;
      const dy = agent.y - lastY;
      let dir = entry.direction;
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
        if (Math.abs(dx) > Math.abs(dy)) {
          dir = dx > 0 ? "right" : "left";
        } else {
          dir = dy > 0 ? "down" : "up";
        }
        entry.lastX = agent.x;
        entry.lastY = agent.y;
        entry.direction = dir;
      }

      const newTextures = agent.spritesheetData.animations[dir].map(
        (_, i) => textureCacheRef.current[`${agent.id}-${dir}-${i}`]
      );
      if (sprite.textures !== newTextures) {
        sprite.textures = newTextures;
      }

      const isMoving =
        agent.path.length > 0 ||
        (agent.targetX !== null &&
          (Math.abs(agent.x - agent.targetX) > 0.1 ||
            Math.abs(agent.y - (agent.targetY ?? 0)) > 0.1));
      if (isMoving && !sprite.playing) {
        sprite.play();
      } else if (!isMoving && sprite.playing) {
        sprite.stop();
        sprite.currentFrame = 0;
      }

      // Chat bubble
      if (agent.isChatting && agent.chatContent) {
        if (!bubbleContainersRef.current[agent.id]) {
          const bubble = new PIXI.Container();
          const bg = new PIXI.Graphics();
          const txt = new PIXI.Text(agent.chatContent, {
            fontFamily: "Arial",
            fontSize: 12,
            fill: 0x3f2e0a,
            wordWrap: true,
            wordWrapWidth: 170,
          });
          const pad = 8;
          const w = txt.width + pad * 2;
          const h = txt.height + pad * 2;
          const r = 10;

          // Shadow
          bg.beginFill(0x000000, 0.2);
          bg.drawRoundedRect(-w / 2 + 2, -h - 24 + 2, w, h, r);
          bg.endFill();

          // Main bg
          bg.beginFill(0xfff8dc);
          bg.lineStyle(1.5, 0xd4a03a, 1);
          bg.drawRoundedRect(-w / 2, -h - 24, w, h, r);
          bg.endFill();

          // Arrow
          bg.beginFill(0xfff8dc);
          bg.lineStyle(1.5, 0xd4a03a, 1);
          bg.moveTo(-6, -24);
          bg.lineTo(6, -24);
          bg.lineTo(0, -17);
          bg.closePath();
          bg.endFill();
          // Fill arrow center to cover line gap
          bg.beginFill(0xfff8dc);
          bg.lineStyle(0);
          bg.moveTo(-5, -23.5);
          bg.lineTo(5, -23.5);
          bg.lineTo(0, -18);
          bg.closePath();
          bg.endFill();

          txt.x = -w / 2 + pad;
          txt.y = -h - 24 + pad;
          bubble.addChild(bg, txt);
          mapContainer.addChild(bubble);
          bubbleContainersRef.current[agent.id] = bubble;
        }
        const bubble = bubbleContainersRef.current[agent.id];
        bubble.x = container.x;
        bubble.y = container.y;
        bubble.zIndex = agent.y + 1000;
        const txt = bubble.children[1] as PIXI.Text;
        if (txt.text !== agent.chatContent) {
          txt.text = agent.chatContent;
          const bg = bubble.children[0] as PIXI.Graphics;
          bg.clear();
          const pad = 8;
          const w = txt.width + pad * 2;
          const h = txt.height + pad * 2;
          const r = 10;

          bg.beginFill(0x000000, 0.2);
          bg.drawRoundedRect(-w / 2 + 2, -h - 24 + 2, w, h, r);
          bg.endFill();

          bg.beginFill(0xfff8dc);
          bg.lineStyle(1.5, 0xd4a03a, 1);
          bg.drawRoundedRect(-w / 2, -h - 24, w, h, r);
          bg.endFill();

          bg.beginFill(0xfff8dc);
          bg.lineStyle(1.5, 0xd4a03a, 1);
          bg.moveTo(-6, -24);
          bg.lineTo(6, -24);
          bg.lineTo(0, -17);
          bg.closePath();
          bg.endFill();

          bg.beginFill(0xfff8dc);
          bg.lineStyle(0);
          bg.moveTo(-5, -23.5);
          bg.lineTo(5, -23.5);
          bg.lineTo(0, -18);
          bg.closePath();
          bg.endFill();

          txt.x = -w / 2 + pad;
          txt.y = -h - 24 + pad;
        }
      } else {
        if (bubbleContainersRef.current[agent.id]) {
          mapContainer.removeChild(bubbleContainersRef.current[agent.id]);
          bubbleContainersRef.current[agent.id].destroy({ children: true });
          delete bubbleContainersRef.current[agent.id];
        }
      }
    }

    // Remove agents that no longer exist
    for (const id of Object.keys(agentContainersRef.current)) {
      if (!world.agents.find((a) => a.id === id)) {
        const entry = agentContainersRef.current[id];
        mapContainer.removeChild(entry.container);
        entry.container.destroy({ children: true });
        delete agentContainersRef.current[id];
      }
    }

    // Sync monsters
    for (const monster of world.monsters || []) {
      if (!monsterContainersRef.current[monster.id]) {
        const container = new PIXI.Container();
        container.zIndex = 5000;

        const body = new PIXI.Graphics();
        body.beginFill(0x991b1b);
        body.lineStyle(1, 0x7f1d1d, 1);
        body.drawCircle(0, 0, 7);
        body.endFill();
        // glowing inner core
        body.beginFill(0xfca5a5, 0.8);
        body.drawCircle(0, 0, 3.5);
        body.endFill();
        container.addChild(body);

        const nameText = new PIXI.Text({
          text: monster.name,
          style: {
            fontFamily: "Arial",
            fontSize: 10,
            fill: 0xffcccc,
          },
        });
        nameText.anchor.set(0.5, 1);
        nameText.y = -12;
        container.addChild(nameText);

        const hpBar = new PIXI.Graphics();
        container.addChild(hpBar);

        mapContainer.addChild(container);
        monsterContainersRef.current[monster.id] = { container, hpBar, nameText };
      }

      const entry = monsterContainersRef.current[monster.id];
      entry.container.x = monster.x * mapData.tileSize + mapData.tileSize / 2;
      entry.container.y = monster.y * mapData.tileSize + mapData.tileSize / 2;
      entry.container.zIndex = Math.floor(monster.y) + 5000;

      const pct = Math.max(0, Math.min(1, monster.hp / monster.maxHp));
      entry.hpBar.clear();
      entry.hpBar.beginFill(0x000000, 0.6);
      entry.hpBar.drawRect(-10, 10, 20, 4);
      entry.hpBar.endFill();
      entry.hpBar.beginFill(pct > 0.5 ? 0x22c55e : pct > 0.2 ? 0xeab308 : 0xef4444);
      entry.hpBar.drawRect(-10, 10, 20 * pct, 4);
      entry.hpBar.endFill();
    }

    for (const id of Object.keys(monsterContainersRef.current)) {
      if (!world.monsters?.find((m) => m.id === id)) {
        const entry = monsterContainersRef.current[id];
        mapContainer.removeChild(entry.container);
        entry.container.destroy({ children: true });
        delete monsterContainersRef.current[id];
      }
    }

    // Sync resources
    const resourceColors: Record<string, number> = {
      herb: 0x4ade80,
      ore: 0x94a3b8,
      wood: 0xa87132,
      crystal: 0x22d3ee,
    };
    for (const res of world.resources || []) {
      if (!resourceContainersRef.current[res.id]) {
        const container = new PIXI.Container();
        container.zIndex = 4000;

        const glow = new PIXI.Graphics();
        const color = resourceColors[res.type] || 0xffffff;
        glow.beginFill(color, 0.35);
        glow.drawCircle(0, 0, 10);
        glow.endFill();
        glow.beginFill(color, 0.9);
        glow.drawCircle(0, 0, 3);
        glow.endFill();
        container.addChild(glow);

        mapContainer.addChild(container);
        resourceContainersRef.current[res.id] = { container, glow };
      }

      const entry = resourceContainersRef.current[res.id];
      entry.container.x = res.x * mapData.tileSize + mapData.tileSize / 2;
      entry.container.y = res.y * mapData.tileSize + mapData.tileSize / 2;
      entry.container.zIndex = Math.floor(res.y) + 4000;
      entry.container.visible = res.quantity > 0;
    }

    for (const id of Object.keys(resourceContainersRef.current)) {
      if (!world.resources?.find((r) => r.id === id)) {
        const entry = resourceContainersRef.current[id];
        mapContainer.removeChild(entry.container);
        entry.container.destroy({ children: true });
        delete resourceContainersRef.current[id];
      }
    }

    // Minimap dots
    if (minimapDots) {
      minimapDots.removeChildren();
      const minimapScale = 0.15;
      const tileSize = mapData.tileSize;
      for (const agent of world.agents) {
        const dot = new PIXI.Graphics();
        const isSelected = agent.id === selectedAgentId;
        dot.beginFill(isSelected ? 0xfacc15 : agent.color);
        dot.drawCircle(0, 0, isSelected ? 4 : 3);
        dot.endFill();
        if (isSelected) {
          dot.lineStyle(1, 0xffffff, 0.8);
          dot.drawCircle(0, 0, 5);
        }
        dot.x = agent.x * tileSize * minimapScale + (tileSize * minimapScale) / 2;
        dot.y = agent.y * tileSize * minimapScale + (tileSize * minimapScale) / 2;
        minimapDots.addChild(dot);
      }
      for (const monster of world.monsters || []) {
        const dot = new PIXI.Graphics();
        dot.beginFill(0xef4444);
        dot.drawRect(0, 0, 4, 4);
        dot.endFill();
        dot.x = monster.x * tileSize * minimapScale + (tileSize * minimapScale) / 2 - 2;
        dot.y = monster.y * tileSize * minimapScale + (tileSize * minimapScale) / 2 - 2;
        minimapDots.addChild(dot);
      }
      for (const res of world.resources || []) {
        if (res.quantity <= 0) continue;
        const dot = new PIXI.Graphics();
        const color = resourceColors[res.type] || 0xffffff;
        dot.beginFill(color);
        dot.drawCircle(0, 0, 2);
        dot.endFill();
        dot.x = res.x * tileSize * minimapScale + (tileSize * minimapScale) / 2;
        dot.y = res.y * tileSize * minimapScale + (tileSize * minimapScale) / 2;
        minimapDots.addChild(dot);
      }
    }
  }, [world.agents, world.monsters, world.resources, mapData.tileSize, selectedAgentId, onSelectAgent]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full cursor-crosshair"
      onClick={() => {
        if (!justDraggedRef.current) {
          onSelectAgent(null);
        }
      }}
    />
  );
}
