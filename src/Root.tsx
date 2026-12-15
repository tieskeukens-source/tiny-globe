import React from 'react';
import {Composition} from 'remotion';
import {SnowThief, SNOWTHIEF_FRAMES} from './videos/snowthief/SnowThief';
import {DarkHouse, DARKHOUSE_FRAMES} from './videos/darkhouse/DarkHouse';
import {LastCard, LASTCARD_FRAMES} from './videos/lastcard/LastCard';
import {Poses} from './Poses';
import {Test} from './Test';
import {Thumb} from './Thumb';
import {Profiel, Banner} from './Brand2';
import {MockupV2} from './MockupV2';
import {CastSheet} from './videos/baarle/CastSheet';
import {BaarleVideo, BAARLE_FRAMES} from './videos/baarle/Bridge';
import {IgboVideo, IGBO_FRAMES} from './videos/igbo/IgboVideo';
import {IgboCast} from './videos/igbo/IgboCast';
import {IgboShortVideo, SHORT_FRAMES} from './videos/igboshort/IgboShortVideo';
import {KuskoyVideo, SHORT_FRAMES as KUSKOY_FRAMES} from './videos/kuskoy/KuskoyVideo';
import {OymyakonVideo, SHORT_FRAMES as OYM_FRAMES} from './videos/oymyakon/OymyakonVideo';
import {GuessVideo, SHORT_FRAMES as GUESS1_FRAMES} from './videos/guess1/GuessVideo';
import {NoMcdVideo, SHORT_FRAMES as NOMCD_FRAMES} from './videos/nomcd/NoMcdVideo';
import {BridgeShort, BRIDGE_FRAMES} from './videos/bridge/Bridge';
import {Oymyakon} from './Oymyakon';
import {CrewSheet} from './videos/block1/CrewSheet';
import {AiTest, AITEST_FRAMES} from './videos/aitest/AiTest';
import {AiEpisode, AIEP_FRAMES} from './videos/aiep/AiEpisode';
import {AiEpisode2, AIEP2_FRAMES} from './videos/aiep2/AiEpisode2';
import {Episode2B, EP2B_FRAMES} from './videos/aiep2/Episode2B';
import {Episode3, EP3_FRAMES} from './videos/aiep3/Episode3';
import {Episode4, EP4_FRAMES} from './videos/aiep4/Episode4';
import {Episode4B, EP4B_FRAMES} from './videos/aiep4/Episode4B';
import {Episode5, EP5_FRAMES} from './videos/aiep5/Episode5';
import {Ledger1, LEDGER1_FRAMES} from './videos/ledger1/Ledger1';
import {Ledger1B, LEDGER1B_FRAMES} from './videos/ledger1/Ledger1B';
import {Ledger2, LEDGER2_FRAMES} from './videos/ledger1/Ledger2';
import {Steady1, STEADY1_FRAMES} from './videos/ledger1/Steady1';
import {Steady2, STEADY2_FRAMES} from './videos/ledger1/Steady2';
import {Steady3, STEADY3_FRAMES} from './videos/ledger1/Steady3';
import {Steady4, STEADY4_FRAMES} from './videos/ledger1/Steady4';
import {Episode4C, EP4C_FRAMES} from './videos/aiep4/Episode4C';
import {BlockPfp, BlockBanner} from './videos/block1/BrandBlock';
import {StreetVideo, SHORT_FRAMES as BLOCK1_FRAMES} from './videos/block1/StreetVideo';
import {Video, estimate, frames, Timings} from './Video';
import {staticFile} from 'remotion';
import {W, H, FPS} from './brand';

export const Root: React.FC = () => (
  <>
    <Composition id="ThumbA" component={Thumb} durationInFrames={1} fps={FPS} width={W} height={H} defaultProps={{variant: 'A'}} />
    <Composition id="ProfielA" component={Profiel} durationInFrames={1} fps={FPS} width={1000} height={1000} defaultProps={{v: 'A'}} />
    <Composition id="BannerA" component={Banner} durationInFrames={1} fps={FPS} width={2560} height={1440} defaultProps={{v: 'A'}} />
    <Composition id="ProfielB" component={Profiel} durationInFrames={1} fps={FPS} width={1000} height={1000} defaultProps={{v: 'B'}} />
    <Composition id="BannerB" component={Banner} durationInFrames={1} fps={FPS} width={2560} height={1440} defaultProps={{v: 'B'}} />
    <Composition id="ProfielC" component={Profiel} durationInFrames={1} fps={FPS} width={1000} height={1000} defaultProps={{v: 'C'}} />
    <Composition id="BannerC" component={Banner} durationInFrames={1} fps={FPS} width={2560} height={1440} defaultProps={{v: 'C'}} />
    <Composition id="SnowThief" component={SnowThief} durationInFrames={SNOWTHIEF_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LastCard" component={LastCard} durationInFrames={LASTCARD_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DarkHouse" component={DarkHouse} durationInFrames={DARKHOUSE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Igbo" component={IgboVideo} durationInFrames={IGBO_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="IgboCast" component={IgboCast} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="IgboShort" component={IgboShortVideo} durationInFrames={SHORT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Kuskoy" component={KuskoyVideo} durationInFrames={KUSKOY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="NoMcd" component={NoMcdVideo} durationInFrames={NOMCD_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Guess1" component={GuessVideo} durationInFrames={GUESS1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="OymyakonShort" component={OymyakonVideo} durationInFrames={OYM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Baarle" component={BaarleVideo} durationInFrames={BAARLE_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Block1" component={StreetVideo} durationInFrames={BLOCK1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BlockPfp" component={BlockPfp} durationInFrames={1} fps={30} width={1000} height={1000} />
    <Composition id="BlockBanner" component={BlockBanner} durationInFrames={1} fps={30} width={2560} height={1440} />
    <Composition id="Block1AI" component={AiEpisode} durationInFrames={AIEP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Block2AI" component={AiEpisode2} durationInFrames={AIEP2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Block2B" component={Episode2B} durationInFrames={EP2B_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="Block3" component={Episode3} durationInFrames={EP3_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="Block4" component={Episode4} durationInFrames={EP4_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="Block4B" component={Episode4B} durationInFrames={EP4B_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="Ledger1" component={Ledger1} durationInFrames={LEDGER1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Steady1" component={Steady1} durationInFrames={STEADY1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Steady2" component={Steady2} durationInFrames={STEADY2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Steady3" component={Steady3} durationInFrames={STEADY3_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Steady4" component={Steady4} durationInFrames={STEADY4_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ledger2" component={Ledger2} durationInFrames={LEDGER2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ledger1B" component={Ledger1B} durationInFrames={LEDGER1B_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Block5" component={Episode5} durationInFrames={EP5_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="Block4C" component={Episode4C} durationInFrames={EP4C_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="AiTest" component={AiTest} durationInFrames={AITEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CrewSheet" component={CrewSheet} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="CastSheet" component={CastSheet} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="MockupV2" component={MockupV2} durationInFrames={1} fps={FPS} width={1920} height={1080} />
    <Composition id="ThumbB" component={Thumb} durationInFrames={1} fps={FPS} width={W} height={H} defaultProps={{variant: 'B'}} />
    <Composition id="ThumbC" component={Thumb} durationInFrames={1} fps={FPS} width={W} height={H} defaultProps={{variant: 'C'}} />
    <Composition id="Poses" component={Poses} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Test" component={Test} durationInFrames={150} fps={FPS} width={W} height={H} />
    <Composition id="Oymyakon" component={Oymyakon} durationInFrames={540} fps={FPS} width={W} height={H} />
    <Composition
      id="Video"
      component={Video as any}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={300}
      defaultProps={{slug: 'oymyakon', timings: estimate('oymyakon'), hasAudio: false}}
      calculateMetadata={async ({props}: any) => {
        let timings: Timings = estimate(props.slug);
        let hasAudio = false;
        try {
          const r = await fetch(staticFile(`audio/${props.slug}/timings.json`));
          if (r.ok) { timings = await r.json(); hasAudio = true; }
        } catch (e) { /* geen audio: schatting */ }
        return {durationInFrames: frames(timings).reduce((a, b) => a + b, 0), props: {...props, timings, hasAudio}};
      }}
    />
  </>
);
