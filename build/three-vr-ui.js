var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { M as MSDFTextRenderer, T as TextRendererRegistry, n as getDefaultKeymapRegistry, m as KeymapRegistry, o as getDefaultUIContext, p as createUIContext, U as UIContext, q as TransitionController, r as Easings, s as DirtyFlag, C as ContentDirection, A as AlignItems, J as JustifyContent, W as Whitespace, t as TextAlign, k as Keyboard, I as InlineBlock, u as Text, B as Block } from "./keyboard-bpKZWTSF.js";
import { v, w, x, y, z, G, H, P, L, O, Q, V, X, Y, Z, _, $, a0 } from "./keyboard-bpKZWTSF.js";
import { Raycaster, Vector2 } from "three";
function isVisibleInHierarchy(node) {
  let current = node;
  while (current) {
    if (!current.visible) {
      return false;
    }
    current = current.parent;
  }
  return true;
}
function applyStateIfPresent(node, stateName) {
  if (node.hasState(stateName)) {
    node.setState(stateName);
  }
}
class InteractionManager {
  constructor(options = {}) {
    __publicField(this, "raycaster", new Raycaster());
    __publicField(this, "pointer", new Vector2());
    __publicField(this, "targets", /* @__PURE__ */ new Map());
    __publicField(this, "occluders", /* @__PURE__ */ new Set());
    __publicField(this, "stateNames");
    __publicField(this, "camera");
    __publicField(this, "domElement");
    __publicField(this, "pointerActive", false);
    __publicField(this, "pointerSelecting", false);
    __publicField(this, "listenersAttached", false);
    __publicField(this, "hoveredNode", null);
    __publicField(this, "selectedNode", null);
    __publicField(this, "wasSelecting", false);
    __publicField(this, "onPointerMove", (event) => {
      this.updatePointerFromEvent(event);
    });
    __publicField(this, "onPointerDown", (event) => {
      this.updatePointerFromEvent(event);
      this.pointerSelecting = true;
    });
    __publicField(this, "onPointerUp", (event) => {
      this.updatePointerFromEvent(event);
      this.pointerSelecting = false;
    });
    __publicField(this, "onPointerLeave", () => {
      this.pointerActive = false;
      this.pointerSelecting = false;
    });
    var _a, _b, _c;
    this.camera = options.camera ?? null;
    this.domElement = options.domElement ?? null;
    this.stateNames = {
      idle: ((_a = options.stateNames) == null ? void 0 : _a.idle) ?? "idle",
      hovered: ((_b = options.stateNames) == null ? void 0 : _b.hovered) ?? "hovered",
      selected: ((_c = options.stateNames) == null ? void 0 : _c.selected) ?? "selected"
    };
    if (options.occluders) {
      for (const occluder of options.occluders) {
        this.occluders.add(occluder);
      }
    }
    if (this.domElement) {
      this.attachDomListeners();
    }
  }
  setCamera(camera) {
    this.camera = camera;
    return this;
  }
  add(node, callbacks = {}) {
    this.targets.set(node, callbacks);
    return this;
  }
  remove(node) {
    if (this.hoveredNode === node) {
      this.hoveredNode = null;
    }
    if (this.selectedNode === node) {
      this.selectedNode = null;
    }
    this.targets.delete(node);
    return this;
  }
  clear() {
    this.targets.clear();
    this.hoveredNode = null;
    this.selectedNode = null;
  }
  addOccluder(object) {
    this.occluders.add(object);
    return this;
  }
  removeOccluder(object) {
    this.occluders.delete(object);
    return this;
  }
  attachDomListeners() {
    if (!this.domElement || this.listenersAttached) {
      return;
    }
    this.domElement.addEventListener("pointermove", this.onPointerMove);
    this.domElement.addEventListener("pointerdown", this.onPointerDown);
    this.domElement.addEventListener("pointerup", this.onPointerUp);
    this.domElement.addEventListener("pointerleave", this.onPointerLeave);
    this.listenersAttached = true;
  }
  detachDomListeners() {
    if (!this.domElement || !this.listenersAttached) {
      return;
    }
    this.domElement.removeEventListener("pointermove", this.onPointerMove);
    this.domElement.removeEventListener("pointerdown", this.onPointerDown);
    this.domElement.removeEventListener("pointerup", this.onPointerUp);
    this.domElement.removeEventListener("pointerleave", this.onPointerLeave);
    this.listenersAttached = false;
  }
  update() {
    if (!this.camera || !this.pointerActive) {
      this.processHit(null, this.pointerSelecting);
      return null;
    }
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.evaluateCurrentRay(this.pointerSelecting);
  }
  updateFromRay(ray, isSelecting) {
    this.raycaster.ray.copy(ray);
    return this.evaluateCurrentRay(isSelecting);
  }
  dispose() {
    this.detachDomListeners();
    this.clear();
    this.occluders.clear();
    this.camera = null;
    this.domElement = null;
  }
  updatePointerFromEvent(event) {
    if (!this.domElement) {
      return;
    }
    const rect = this.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    this.pointer.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerActive = true;
  }
  evaluateCurrentRay(isSelecting) {
    const closestHit = this.findClosestHit();
    this.processHit(closestHit, isSelecting);
    return closestHit;
  }
  findClosestHit() {
    let closestDistance = Infinity;
    let closestHit = null;
    for (const occluder of this.occluders) {
      if (!isVisibleInHierarchy(occluder)) {
        continue;
      }
      const hits = this.raycaster.intersectObject(occluder, true);
      if (hits.length > 0 && hits[0].distance < closestDistance) {
        closestDistance = hits[0].distance;
      }
    }
    for (const node of this.targets.keys()) {
      if (!isVisibleInHierarchy(node)) {
        continue;
      }
      const hits = this.raycaster.intersectObject(node, true);
      if (hits.length > 0 && hits[0].distance < closestDistance) {
        closestDistance = hits[0].distance;
        closestHit = {
          node,
          point: hits[0].point,
          distance: hits[0].distance
        };
      }
    }
    return closestHit;
  }
  processHit(hit, isSelecting) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const nextHovered = hit ? hit.node : null;
    const prevHovered = this.hoveredNode;
    if (prevHovered !== nextHovered) {
      if (prevHovered) {
        (_b = (_a = this.targets.get(prevHovered)) == null ? void 0 : _a.onLeave) == null ? void 0 : _b.call(_a, {
          node: prevHovered,
          hit: null
        });
      }
      this.hoveredNode = nextHovered;
      if (nextHovered) {
        (_d = (_c = this.targets.get(nextHovered)) == null ? void 0 : _c.onHover) == null ? void 0 : _d.call(_c, {
          node: nextHovered,
          hit
        });
      }
    }
    const selectStarted = isSelecting && !this.wasSelecting;
    const selectEnded = !isSelecting && this.wasSelecting;
    this.wasSelecting = isSelecting;
    if (selectStarted && nextHovered) {
      this.selectedNode = nextHovered;
      (_f = (_e = this.targets.get(nextHovered)) == null ? void 0 : _e.onSelectStart) == null ? void 0 : _f.call(_e, {
        node: nextHovered,
        hit
      });
    }
    if (selectEnded && this.selectedNode) {
      const releasedNode = this.selectedNode;
      this.selectedNode = null;
      (_h = (_g = this.targets.get(releasedNode)) == null ? void 0 : _g.onSelectEnd) == null ? void 0 : _h.call(_g, {
        node: releasedNode,
        hit
      });
      if (releasedNode === nextHovered) {
        (_j = (_i = this.targets.get(releasedNode)) == null ? void 0 : _i.onClick) == null ? void 0 : _j.call(_i, {
          node: releasedNode,
          hit
        });
      }
    }
    for (const node of this.targets.keys()) {
      if (node === nextHovered) {
        const targetState = isSelecting ? this.stateNames.selected : this.stateNames.hovered;
        applyStateIfPresent(node, targetState);
      } else {
        applyStateIfPresent(node, this.stateNames.idle);
      }
    }
  }
}
const update = (deltaSeconds) => {
  getDefaultUIContext().update(deltaSeconds);
};
const FontLibrary = {
  addFont(name, json, texture) {
    return getDefaultUIContext().fonts.addFont({ name, json, texture });
  },
  loadFont(params) {
    return getDefaultUIContext().fonts.loadFont(params);
  },
  hasFont(name) {
    return getDefaultUIContext().fonts.hasFont(name);
  },
  getFont(name) {
    return getDefaultUIContext().fonts.getFont(name);
  },
  setFontFamily(subscriber, fontFamily) {
    getDefaultUIContext().fonts.setFontFamily(subscriber, fontFamily);
  },
  setFontTexture(subscriber, textureOrUrl) {
    getDefaultUIContext().fonts.setFontTexture(subscriber, textureOrUrl);
  },
  getFontOf(subscriber) {
    return getDefaultUIContext().fonts.getFontOf(subscriber);
  },
  dispose() {
    getDefaultUIContext().fonts.dispose();
  }
};
const ThreeVRUI = {
  Block,
  Text,
  InlineBlock,
  Keyboard,
  FontLibrary,
  update,
  TextAlign,
  Whitespace,
  JustifyContent,
  AlignItems,
  ContentDirection,
  DirtyFlag,
  Easings,
  InteractionManager,
  TransitionController,
  UIContext,
  createUIContext,
  getDefaultUIContext,
  KeymapRegistry,
  getDefaultKeymapRegistry,
  TextRendererRegistry,
  MSDFTextRenderer
};
const ThreeMeshUI = ThreeVRUI;
export {
  AlignItems,
  v as BackgroundSize,
  w as BestFit,
  Block,
  x as ClippingController,
  ContentDirection,
  DirtyFlag,
  Easings,
  y as FontKerning,
  FontLibrary,
  z as FontRegistry,
  G as Frame,
  InlineBlock,
  InteractionManager,
  JustifyContent,
  Keyboard,
  KeymapRegistry,
  MSDFTextRenderer,
  H as MaterialController,
  P as PROPERTY_REGISTRY,
  L as StateController,
  O as StyleStore,
  Text,
  TextAlign,
  TextRendererRegistry,
  Q as TextType,
  ThreeMeshUI,
  ThreeVRUI,
  TransitionController,
  UIContext,
  V as UINode,
  X as UpdateScheduler,
  Whitespace,
  Y as createFontAsset,
  createUIContext,
  ThreeVRUI as default,
  Z as disposeSharedFrameGeometry,
  getDefaultKeymapRegistry,
  getDefaultUIContext,
  _ as getSharedFrameGeometry,
  $ as isSharedGeometry,
  a0 as resolveSpacing,
  update
};
//# sourceMappingURL=three-vr-ui.js.map
