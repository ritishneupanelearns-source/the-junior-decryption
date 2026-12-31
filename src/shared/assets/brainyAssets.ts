/**
 * Central typed manifest for optimized Brainy WebP assets exported from
 * `Decrypter Documetation/computer book resources assets.zip`.
 * Master PNGs remain untouched in the zip archive; web copies live in `/public/assets/brainy/`.
 */
export interface BrainyAssetMeta {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly sourceMaster: string;
  readonly defaultAlt: string;
}

export const BRAINY_ASSETS = {
  // Characters & learning scenes
  brainyWave: {
    src: '/assets/brainy/brainy-wave.webp',
    width: 493,
    height: 760,
    sourceMaster: 'Brainy-M.png',
    defaultAlt: 'Brainy the blue robot waving hello',
  },
  brainyThumbsUp: {
    src: '/assets/brainy/brainy-thumbs-up.webp',
    width: 368,
    height: 560,
    sourceMaster: 'brainy b png cm.png',
    defaultAlt: 'Brainy giving an encouraging thumbs-up',
  },
  brainyPoint: {
    src: '/assets/brainy/brainy-point.webp',
    width: 560,
    height: 507,
    sourceMaster: 'blue pointing cm.png',
    defaultAlt: 'Brainy pointing to the next step',
  },
  brainyPinkIdea: {
    src: '/assets/brainy/brainy-pink-idea.webp',
    width: 432,
    height: 560,
    sourceMaster: 'pink brainy cm.png',
    defaultAlt: 'Pink Brainy holding a glowing lightbulb',
  },
  brainyPinkMic: {
    src: '/assets/brainy/brainy-pink-mic.webp',
    width: 560,
    height: 380,
    sourceMaster: 'message and mic cm.png',
    defaultAlt: 'Pink Brainy sending sound waves and messages',
  },
  brainySafety: {
    src: '/assets/brainy/brainy-safety.webp',
    width: 600,
    height: 385,
    sourceMaster: 'p n b cm.png',
    defaultAlt: 'A learner and Brainy checking digital lock and safety symbols',
  },
  studentThink: {
    src: '/assets/brainy/student-think.webp',
    width: 520,
    height: 438,
    sourceMaster: 'anjali cartoon think cm.png',
    defaultAlt: 'A student thinking carefully about a clue',
  },
  studentIdea: {
    src: '/assets/brainy/student-idea.webp',
    width: 520,
    height: 423,
    sourceMaster: 'anjali idea cm.png',
    defaultAlt: 'A student having a bright idea at a laptop',
  },
  studentCode: {
    src: '/assets/brainy/student-code.webp',
    width: 520,
    height: 431,
    sourceMaster: 'pratik vs code cm.png',
    defaultAlt: 'A student exploring code on a laptop',
  },
  profRobot: {
    src: '/assets/brainy/prof-robot.webp',
    width: 201,
    height: 460,
    sourceMaster: 'prof cm.png',
    defaultAlt: 'Professor robot sharing a tip',
  },
  yakMonster: {
    src: '/assets/brainy/yak-monster.webp',
    width: 483,
    height: 560,
    sourceMaster: 'yak cm.png',
    defaultAlt: 'A friendly fluffy horned yak monster waiting for a pretend password',
  },
  pinkYakFriends: {
    src: '/assets/brainy/pink-yak-friends.webp',
    width: 536,
    height: 560,
    sourceMaster: 'pink yak cm.png',
    defaultAlt: 'Pink Brainy smiling beside the happy yak monster',
  },
  arRobot: {
    src: '/assets/brainy/ar-robot.webp',
    width: 456,
    height: 520,
    sourceMaster: 'AR cm.png',
    defaultAlt: 'A cheerful red screen robot jumping with excitement',
  },

  // Props & accents
  propSwitch: {
    src: '/assets/brainy/prop-switch.webp',
    width: 560,
    height: 524,
    sourceMaster: 'switch cm.png',
    defaultAlt: 'A hand flipping a light switch ON and OFF',
  },
  propPaintCup: {
    src: '/assets/brainy/prop-paint-cup.webp',
    width: 560,
    height: 426,
    sourceMaster: 'blue cup cm.png',
    defaultAlt: 'A pencil cup filled with colored pencils and stacked books',
  },
  propBell: {
    src: '/assets/brainy/prop-bell.webp',
    width: 520,
    height: 404,
    sourceMaster: 'bell cm.png',
    defaultAlt: 'A bright golden chime bell',
  },
  propTea: {
    src: '/assets/brainy/prop-tea.webp',
    width: 460,
    height: 421,
    sourceMaster: 'tea cm.png',
    defaultAlt: 'A warm teacup for a calm study break',
  },
  propTrophy: {
    src: '/assets/brainy/prop-trophy.webp',
    width: 480,
    height: 472,
    sourceMaster: 'trophy cm.png',
    defaultAlt: 'A golden trophy celebrating completion',
  },
  propStar: {
    src: '/assets/brainy/prop-star.webp',
    width: 183,
    height: 240,
    sourceMaster: 'ystar cm.png',
    defaultAlt: '',
  },
  propSparkles: {
    src: '/assets/brainy/prop-sparkles.webp',
    width: 240,
    height: 240,
    sourceMaster: 'green stars cm.png',
    defaultAlt: '',
  },
  propGears: {
    src: '/assets/brainy/prop-gears.webp',
    width: 220,
    height: 161,
    sourceMaster: 'gear cm.png',
    defaultAlt: '',
  },
  propHorizon: {
    src: '/assets/brainy/prop-horizon.webp',
    width: 1600,
    height: 298,
    sourceMaster: 'flower cm.png',
    defaultAlt: '',
  },
  propBooks: {
    src: '/assets/brainy/prop-books.webp',
    width: 360,
    height: 355,
    sourceMaster: 'books cm_1.png',
    defaultAlt: '',
  },

  // Artboard backgrounds (16:9 reference canvases with soft organic edge shapes)
  bgCreamWave: {
    src: '/assets/brainy/bg-cream-wave.webp',
    width: 1600,
    height: 905,
    sourceMaster: 'Artboard 1 copy.png',
    defaultAlt: '',
  },
  bgCreamCoral: {
    src: '/assets/brainy/bg-cream-coral.webp',
    width: 1600,
    height: 900,
    sourceMaster: 'Artboard 1 copy 2.png',
    defaultAlt: '',
  },
  bgSandWave: {
    src: '/assets/brainy/bg-sand-wave.webp',
    width: 1600,
    height: 905,
    sourceMaster: 'Artboard 1 copy 3.png',
    defaultAlt: '',
  },
  bgStoneMint: {
    src: '/assets/brainy/bg-stone-mint.webp',
    width: 1600,
    height: 904,
    sourceMaster: 'Artboard 1.png',
    defaultAlt: '',
  },
} as const satisfies Record<string, BrainyAssetMeta>;

export type BrainyAssetKey = keyof typeof BRAINY_ASSETS;
