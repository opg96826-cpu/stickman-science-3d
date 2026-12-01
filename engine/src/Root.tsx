import React from "react";
import { Composition } from "remotion";
import "@fontsource/inter/900.css";
import { Main } from "./Main";
import { NvidiaV4 } from "./videos/NvidiaV4";
import { Winslow, DURATION } from "./videos/Winslow";
import { DemonCore, DURATION as DEMON_CORE_DURATION } from "./videos/DemonCore";
import { NuclearBoyScout, DURATION as NUCLEAR_BOY_SCOUT_DURATION } from "./videos/NuclearBoyScout";
import { ChernobylElephantsFoot, DURATION as CHERNOBYL_DURATION } from "./videos/ChernobylElephantsFoot";
import { LakeNyos, DURATION as LAKE_NYOS_DURATION } from "./videos/LakeNyos";
import { Molasses, DURATION as MOLASSES_DURATION } from "./videos/Molasses";
import { Carrington, DURATION as CARRINGTON_DURATION } from "./videos/Carrington";
// DURATION: set durationInFrames = ceil(voiceover_seconds * 30). Use --props or edit per video.
export const Root: React.FC = () => <>
  <Composition id="Main" component={Main} width={720} height={1280} fps={30} durationInFrames={60} />
  <Composition id="NvidiaV4" component={NvidiaV4} width={720} height={1280} fps={30} durationInFrames={661} />
  <Composition id="Winslow" component={Winslow} width={720} height={1280} fps={30} durationInFrames={DURATION} />
  <Composition id="DemonCore" component={DemonCore} width={720} height={1280} fps={30} durationInFrames={DEMON_CORE_DURATION} />
  <Composition id="NuclearBoyScout" component={NuclearBoyScout} width={720} height={1280} fps={30} durationInFrames={NUCLEAR_BOY_SCOUT_DURATION} />
  <Composition id="ChernobylElephantsFoot" component={ChernobylElephantsFoot} width={720} height={1280} fps={30} durationInFrames={CHERNOBYL_DURATION} />
  <Composition id="LakeNyos" component={LakeNyos} width={720} height={1280} fps={30} durationInFrames={LAKE_NYOS_DURATION} />
  <Composition id="Molasses" component={Molasses} width={720} height={1280} fps={30} durationInFrames={MOLASSES_DURATION} />
  <Composition id="Carrington" component={Carrington} width={720} height={1280} fps={30} durationInFrames={CARRINGTON_DURATION} />
</>;