// The heavy lifting, as pure functions of the quality setting. No React, no DOM: safe in a worker.
import { buildTextures } from '../lib/textures'
import { buildBag } from '../parts/Bag.geo'
import { buildHair, buildHairCore } from '../parts/Hair.geo'
import { buildFace, buildHeadphones } from '../parts/Head.geo'
import { buildProps } from '../parts/Props.geo'
import { buildLegs, buildOutfit } from '../parts/Outfit.geo'

export const jobs = { hair: buildHair, tex: buildTextures, outfit: buildOutfit, face: buildFace, bag: buildBag, phones: buildHeadphones, legs: buildLegs, hairCore: buildHairCore, props: buildProps }
