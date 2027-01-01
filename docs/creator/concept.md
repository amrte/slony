# Elephant creator: concept

A page next to the gallery where you build your own elephant and print it.

**Built so far:** `create.html` with 31 poses that work in every style (`src/creator/poses.js`; the joints are in `posing.js`), posing by hand, 26 styles, 89 materials with their own relief (`stuff.js`), elephants from words and voices (`origins.js`), things to swallow (`things.js`), breeding with a family tree and the dream machine (`family.js`, `marriage.js`; shapes of the gallery in `public/shapes`), useful, moving and stacked elephants (`works.js`), 45 crossings with animals, plants, mushrooms and buildings (`crossings.js`: `beasts.js`, `birds.js`, `sea.js`, `plants.js`, `places.js`; the anatomy tools are in `nature.js`, skins in `pelts.js`), ideas (elephants as maps of distances in `volume.js`, holes and ruins in `remake.js`, several moments in one solid in `moments.js`, two faces in `faces.js`, the blind men's elephant in `blind.js` with the materials of `relief.js`), settings for seven body parts and eight extra ones (eyes, mouth, feet, hair, wings, back, hat, something to hold; `extras.js`), a different style per part, several heads, trunks or legs, bending,

**Unusual crafts** (`crafts.js`, `grown.js`): knitted, wickerwork, kintsugi, cloisonné enamel, bismuth crystal, Agra stone lace with a calf inside, stained glass lamp, a jointed puppet that is printed in one go (`puppet.js`: ball in ball, every part measured as a solid of its own, so the air between them is exact at any size; `clashes()` leaves out joints that would be stuck), a starry sky lamp (`starlamp.js`: every hole lies on the line from the light to a real star; `view.sky()` shows the light on the walls, blurred by the width of the light), a tree (space colonisation), coral (a Turing pattern grown on the skin), magnetic liquid, a radiolarian skeleton, beadwork and paper coils (`pieces.js`), four artists in relief, Van Gogh, Klimt, Mondrian and Hokusai (`painters.js`), real fur with hair direction, locks, curls and coat patterns (`fur.js`), one single line that grows over the whole skin, frost with icicles (`threads.js`), and an anatomical model (`anatomy.js`: about forty muscles with course, width, tendons and fibres, laid out in the standing elephant and carried along by every pose). They follow the limbs: `limbs.js` tells for every point how far along and around which leg, trunk or ear it lies, and measures length in girths, so patterns get smaller where a limb gets thinner and never stretch. Works on every pose and every hybrid.

**Geometry and waves** (`geometry.js`, `fourier.js`): six surfaces of sines and cosines that never end (gyroid, Schwarz P, diamond and others) as two mazes in two colours; limbs that are turning polygons, stars and fluted columns; the figures of Chladni, where two waves on the skin cancel out; polyhedra that fill space without gaps; and the elephant of von Neumann. For that one the outline is taken apart into turning circles (a Fourier series). Every layer uses more of them than the one outside it. It works with any pose and crossing, and with the ten numbers that Mayer, Khairy and Howard published in 2010. On screen the circles draw it.

**Cats** (`cats.js`, under Unusual crafts; the hair itself is `fur.js`): twelve cats to begin with, from grey tabby to Siamese. A coat is put together as in nature: the kind of tabby (tiger stripes, marbled, spots, ticking, dark points or none, with the M on the forehead and the lines at the eyes), then ginger patches, then the white, which spreads from paws, belly and nose upwards as its slider grows. White socks, bib, face stripe and tail tip can be set by themselves, and so can both eye colours, the pupils, the nose, the whiskers, and length, curl and lie of the hair. There are eyelids and a look from gentle to grumpy, eyebrow hairs, a white crescent at the throat, hind socks that are longer than the front ones, and markings that show only on the face. A cat's body is among the crossings, with pointed ears (also an ear shape for every elephant). Every craft can now be put on another body right on its own page.

**Wood inlay** (`inlay.js`, under Unusual crafts): marquetry with stars, flowers, tumbling blocks, herringbone or a sunburst. Every piece has its own direction of grain and comes from its own place of the board; where parts of the elephant meet there is a dark border with a pale line, as on old boxes.

**Pop-up card** (`popup.js`, `cutout.js`, under Unusual crafts): real paper engineering. All layers stand parallel to the back leaf and hang on level strips, so everything is a set of parallelograms and folds flat; the card is made just large enough that nothing sticks out when it is closed. Three ways to build it: layer upon layer (slices of the body, each ear unfolded and glued on as a leaf of its own), cut from one sheet (the elephant leaves its own hole in the card), and slotted crosswise (two families of sheets at 45° to the fold). Around it grass, tree and sun, moon and stars, or balloons. Your own words stand on the front edge, in any alphabet, held together by a paper border. Because of the parallelograms the whole movement is one slant of the finished model, so it opens and closes on the page at once and can be filmed. For the single sheet there is a pattern as a PDF with every cut and fold; nobody has cut one from real paper yet.

**Colours of the page** (`src/style.css`, top): white panels, dark blue-grey words, soft grey buttons, one blue for what is chosen. Every rule uses these names, no page has colours of its own. The usual backdrop is a light sky blue; `LIGHT` in `surprise.js` lists the light ones, which also come first among the choices. All small pictures (`public/kinds`, `poses`, `stuff`) stand on that sky blue, clear glass on a stronger one.

**Legends and wonders** (`legends.js`, skins at the end of `pelts.js`): creatures with controls of their own (`own` in the recipe: a pick or a range; what is chosen is kept in `doc.idea.own[creature]`). Many glow by themselves (a colour whose fourth number is above 2). The rule for each new one: real detail, a look from close up, every control changes the picture (`own.mjs`), nine poses and all ends of the controls in one closed piece that stands and can move (`zq.mjs`), menu picture. Done: dragon, phoenix, volcano (`legends.js`); three-headed serpent, winged unicorn, kraken with a ship (`fables.js`); lantern fish, axolotl, chameleon (`rarities.js`); triceratops, stegosaurus, pangolin (`ancients.js`); orchid mantis, balloon, carousel (`marvels.js`). tyrannosaurus, brachiosaurus, spinosaurus, ankylosaurus, pteranodon, microraptor (`dinos.js`). raptor, parasaurolophus, plesiosaur (`dinos2.js`); quetzalcoatlus, therizinosaurus, mosasaurus (`dinos3.js`). In dreams the controls of these creatures are set by chance (`byChance`), and there are themes for dinosaurs and legends. Submarine, cuckoo clock, gramophone (`contraptions.js`). Thundercloud, planet with rings, hut on chicken legs (`wonders.js`); hatchling, dimetrodon, mammoth in the ice (`dinos4.js`). Ramen, wedding cake, sundae (`treats.js`). Pysanka, tin robot, tree house (`keepsakes.js`). Tupandactylus, Amargasaurus, Dunkleosteus (`dinos5.js`); Meganeura, Pachycephalosaurus, Oviraptor (`dinos6.js`). Sea slug, frilled lizard, flytrap (`oddities.js`). Teapot, grand piano, accordion (`household.js`). Yi qi, Opabinia, Carnotaurus (`dinos7.js`). New Year tree, snowman, gingerbread house (`festive.js`). Rhamphorhynchus, Archelon, Arthropleura (`dinos8.js`). Pirate ship, airship, treasure chest (`voyages.js`). Leafy sea dragon, lionfish, hummingbird (`oddities2.js`). Archaeopteryx, Styracosaurus, Diplodocus (`dinos9.js`). Ferris wheel, tram, clockwork of the planets (`fairground.js`). Griffin, golem, genie (`myths.js`). Giant ground sloth, glyptodon, Dimorphodon (`dinos10.js`). Atlas moth, rainforest frog, jack-in-the-box (`surprises.js`). Sphinx, terror bird, rocking horse (`keepers.js`). Ichthyosaurus, armadillo, peacock spider (`dancers.js`). Paper lantern dragon, Hallucigenia, samovar (`parade.js`). Woolly rhinoceros, narwhal, observatory (`northern.js`). Toucan, yeti, typewriter (`curios.js`). Deinocheirus, mandarin fish, sewing machine (`makers.js`). Kosmoceratops, Nyctosaurus, village in a snow globe (`winter.js`). Cerberus, secretary bird, Longisquama (`guards.js`). Anomalocaris, bird of paradise, garden on the move (`wanderers.js`). Manta ray, leshy, Concavenator (`woodland.js`). Basilisk, betta fish, honey hive (`veils.js`). Star-nosed mole, hippocampus, jukebox (`nightlife.js`).

**Every part of the elephant has a job, or the thing takes the place of a part of the elephant** (the owner's wish; never a box with a head on a pipe). Two ways: the thing replaces the belly of a whole elephant (`torso.js`: rump, belly, chest, thick neck, legs and tail in one skin), as in the accordion and the jukebox; or parts of the elephant become parts of the thing (`fused.js`), as in the teapot (spout), observatory (head = dome, trunk = telescope), gramophone (trunk = horn), samovar (head = belly, ears = handles, trunk = tap). The recipe may name its best pose as `stance`. The pose tilts the head after the build: aim at a point of the world with `put` and `take` from `posing.js`. tram (head = cab, eyes = headlights, trunk = pole on the wire), chest (head = lid), lighthouse (trunk = the tower). Before anything ships: walk round it, four large views (`front, face on, other side, behind`), and mend what is ragged, buried, crooked or loose. Snow globe, honey hive and typewriter are bellies of whole elephants now. Windmill (the trunk is the axle, the head the cap), Ferris wheel (it turns on the flanks) and wedding cake (a slice is cut from the belly) live in `bodies.js`. Gingerbread house (roof on the back, door in the flank), hut (the trunk is the chimney) and ramen (the belly is the bowl) live in `hearth.js`. In a skin T counts turns (0 to 1), not radians. Carousel (the elephant is its axis), New Year tree (a coat of fir, the star on the trunk) and pysanka (the belly is the egg) live in `revels.js`. Hot-air balloon (the envelope is the elephant), sundae (scoops, waffle legs, wafer ears, a swirl for a trunk) and clockwork of the planets (the works are in the belly) live in `aloft.js`. Eiffel Tower (its legs, an open belly, the trunk is the spire), rocket (the legs are the engines) and piano (the back opens as the lid) live in `grandeur.js`. Teapot (the trunk pours, the tail is the handle), cuckoo clock (the dial in the flank) and castle (the legs are towers, the trunk is the drawbridge) live in `heirlooms.js`; a recipe may give the trunk its own shape in the room with `trunk(line)`. Pagoda (the tower stands on the trunk), planet (the belly is the globe) and tree house (the trunk is the bough with the swing) live in `afield.js`. Oak (a crown for a back, an owl in the belly), fly agaric (the back is the cap, the trunk a second toadstool) and morel live in `thicket.js`. Cactus (a whole elephant of ribs and spines, each foot in its own pot), coffee mill (the back is the hopper, the trunk turns the crank) and kelpie (the water horse, with marsh lights) live in `lochs.js`. Rose (the bloom is the back, the trunk carries a rose of its own) and chanterelle (the back is a cup that holds the rain, the trunk a trumpet) live in `orchard.js`. Corn was rebuilt too, but the owner liked the first one better (the elephant grows out of the cob in its husk), so that one is back in `plants.js`: a thing that already grows together is left alone. The volcano was looked at and stays: the mountain is its back. Space and astrophysics (the owner's wish for what comes next) is a family of its own in `cosmos.js`: black hole (the belly gives no light back, the disc of light goes round it, the trunk feeds it a star), space station (ears are solar panels, the trunk is the arm, the docked ship is the tail) and astronaut (the whole elephant in a suit). In `deepsky.js`: wormhole (the waist is the tunnel, the trunk goes in at one mouth and comes out behind as the tail, forelegs and hind legs stand in two worlds), space telescope (mirrors for ears and on the back, the trunk holds the small mirror) and star nursery (pillars of dust on the back, a cradle of stars in the belly). In `voyagers.js`: pulsar (beams from trunk and tail, field lines round the belly, its signal under its feet), comet (the trunk carries the Sun, both tails point away from it; `longtail` keeps their length in every pose) and Mars rover (six wheels on rocking arms, the generator is the tail). In `giants.js`: gas giant (its eye is a great storm, the trunk a whirlwind, the ears are orbits with moons, the tusks lightning), constellation (only stars and thin lines; the contour is bold, the rest faint) and the Sun (arcs of fire, spots, flames for ears; in an eclipse the face goes black and its crown shows). In `cosmics.js`, chosen by the owner: colliding galaxies (`twin` turns the finished, posed elephant half round an axis, so the two trunks wind round each other exactly; `held` keeps them still), invisible matter (a piece of the night before the same night; only bent light shows it) and the first second (a burst at the tip of the trunk, the oldest light on the head, atoms, stars and galaxies further back, the Earth at the end of the tail). In `worlds.js`: ocean moon (ice cut open on the flanks, jellyfish and hot vents in the dark water, a geyser for a trunk, fins for ears), world of fire and frost (one side always day, one always night; basalt columns for ears, a river of lava for a trunk) and spiral galaxy (nothing solid: arms that change colour from the heart to the rim). In `skies.js`: Mars base (the belly is a garden under glass, the legs are landing legs, the ears farms under pink lamps, the trunk a walkway with an airlock), supernova (whole elephant, only its heart bursts: torn petals, light, splinters, cracks that run through the head) and northern lights (curtains of light for ears, crest and trunk over a village in the snow). Ideas still open there: the Moon with its phases, a sounding of gravitational waves, a solar sail, an exoplanet zoo, a time dilation clock. **The head belongs to its world too** (the owner's wish: the same head everywhere is too obvious a pattern). `skulls.js` holds heads built from scratch, skull, trunk, ears, tusks and eyes: machine, space module, broken ice, lines of light, whirl, telescope, cloud, stone keep (castle), piano (the trunk is one long keyboard: the owner loves it), fine china (teapot), jukebox (records for ears, a microphone at the end of a trunk of singles), pastry (cake: a trunk of macarons) steam engine (locomotive: driving wheels for ears), great storm, stars and lines, fire, spiral galaxy, bent light, and first light. They follow the same bones, so pose and sliders keep working. A recipe brings its own with `finish(…, { face })`; under Head anybody can put any of them on any creature (`idea.face`). For the turn of the year 2026 to 2027 (`newyear.js`): the Fire Goat (coal with embers, a red cloth with the year, a lantern in the trunk), 2027 in foil balloons (the number is the belly), fireworks (the ears are bursts, the legs towers with lit windows) and champagne (neck of the bottle = trunk, glasses = legs, corkscrew = tail). The solar inverter (`inverter.js`, after the owner's photos) shows the rule at work: its heat sink is the rump, its cable glands the legs, the cable the trunk, solar panels the ears, plus and minus the tusks; no brand name on it. Every new creature gets a head of its own kind; tram (its cab; headlamps, lattice pole, folding doors), windmill (shingled cap, cogwheel, lattice vanes) samovar (fluted urn, turned spout, openwork handles), gramophone (tone arm, listening horns), typewriter (ribbon spools for eyes, typed pages, a trunk of round keys) sewing machine (buttons, quilted ears, a trunk of cotton reels), carousel (carved head, mirrors with bulbs, a twisted pole), submarine (diver's helmet, a jointed arm with a claw, lamps), balloon (golden suns round the eyes, parasols, a windsock), treasure chest (keyhole eyes, a chain, maps, sabres), observatory (dome with a slit, star dials, a drawtube telescope, moons), lighthouse (a cliff with caves, breakers, a tower of cut stone), airship (a flyer in goggles, ring engine, propeller), pirate ship (headscarf and eyepatch, anchor cable, sails, guns) and cuckoo clock (a house with shuttered windows, a folding lattice, vine leaves, antlers), Ferris wheel (a booth with targets for eyes, a roller coaster, candyfloss, popcorn), orrery (hoops and jewels, a shaft of cogs, great gears, clock hands) and jack-in-the-box (a painted jester, a spring with a glove, points with bells, blowers), rocking horse (turned wood, beads, painted boards, handles), snow globe (knitted stitch by stitch: mittens, buttons, needles, a bobble hat), accordion (a bellows, grilles, pearls), painted egg (an egg in a wreath, plaited straw with the wax pen, petals, candles), coffee mill (a bean, cups, leaves with cherries, scoops), ramen (noodles, eggs, fish cake, prawns, a headband), sundae (a half-peeled banana, fan wafers, biscuits), beehive (a straw skep, running honey, bee wings, lavender), snowman (the carrot, coal, snow crystals, twigs), New Year tree (a glass bauble, a young fir, velvet bows), gingerbread house (biscuits, iced hearts, candy canes), Eiffel Tower (open ironwork, station clocks, street lamps), pagoda (a paper lantern, folding fans, bamboo), wormhole (a net of space, windows to the other side), planet (the Man in the Moon of 1902, asteroids, ring pieces, comets) and rocket (a cockpit, stages, radar, ray guns) have theirs. The astronaut keeps a living head, because there is a living elephant in the suit; so do plants, animals and legends. Only the robot and a few plants may still follow. The old head stays to be chosen under Head. New things must follow the same rule from the start.
 All of them stand on one page, `create.html#zoo` (`zoo.js`): put each new batch at the front of `NEWEST` there. Next, in this order: more from deep time (Concavenator, a cave bear); real ones (okapi, leafy katydid); things (a printing press); tales (a selkie).

**Dream machine** (`dream.js`, `visions.js`, `alive.js`; from the main page, the Start page, or `create.html#dream`): one elephant turns into the next, without end. Two workers prepare while one looks: the first makes the next elephant in full quality (and then refines the present one), the second makes 7 to 15 steps between the two. It never changes before the next one is ready and the present one was seen for 13 seconds. Two pictures are blended, so few steps are enough, and dust from the skin of the first settles as the second. It is always night: one moon, still water that mirrors the scene from an eye below the floor, fireflies. The eye swings to and fro in front of the elephant, never behind it, and is as far away as it takes to see all of it (measured on 500 points of the skin); there is no close-up. It can be pushed by hand. Sound is made in the browser and is off until asked for. Themes, stay, next, more like this, catch; after waking a diary shows everything that was dreamt. *Screensaver*: the whole screen with nothing on it, no cursor, the display stays awake; also from the link `create.html#daydream`. Workers are replaced every 12 dreams, so it can run all night.

**They move** (`alive.js`): no bones. After building, the worker asks for every point which part it belongs to, and measures along the skin how far it is from where its ear, trunk, tail, wing or head begins. The graphics card turns each point by that distance, so nothing can tear, and what touches something else (a trunk in the mouth) is held at both ends. `Life` decides when: ears beat now and then, the trunk swings and lifts, the tail whips, spread wings beat, the eyelids close, it breathes, shifts its weight, and turns its head to whoever looks. A tap greets it. Before it changes it comes to rest. Of a museum scan nobody knows the parts, so it only breathes and sways. With reduced motion nothing moves.

**Breeding** (`family.js`, `marriage.js`): from the Start page, from Kind, or from any elephant in the gallery (`create.html#breed=name`). Two scans: one takes the skin of the other. With an elephant of the workshop: front of one, back of the other. "Melted into each other" is still there, but no longer the first choice. Crumbs are left out, a child is always one piece.

**Legs and trunk in every pose** (`poses.js`, `air.js`): on another body shape the trunk opens step by step until it is free, unless somebody bent it by hand; no leg stands in another one and the trunk is never inside chest, legs or tusks; at the usual size there are at least 11 cm of air between the legs (for an elephant 2 m tall) in the six sitting and lying poses. Steps fit the length of the body (`strideOf`), so short bodies and very long legs do not step on their own feet. Every foot ends in a flat sole, cut on the straight leg in `plan.js`, so it is also right in the air or lying down.

**Light** (`light.js`, under Skin, Light and background): daylight, early morning, evening sun and moonlight. Of each one the direction, height, shadow edges, shadow depth, strength and colours can be set, and all of it is kept in the elephant and its link (`doc.light`, only what differs from the mood). The shadow is looked up by distance: crisp where the feet stand, softer the further it falls. The sky is drawn from the sun's place, the ground fades into it, and metal and glass mirror it. Ears of living elephants let a low sun shine through. Changing the light never builds the elephant again. The eye may look up at the elephant but never goes under the floor. The shadow theatre and the star lamp bring their own light. The gallery uses the same sun, sky and moon (`stage.js`, `LIGHTS`); its daylight stays the studio softbox, and the comparison with the photo is always in daylight.

**Relativity** (`relativity.js`, in the space family): what Einstein says, as shape and not as decoration. *Gravitational wave*: the body, the legs and the skull are really squeezed one way and stretched the other, half a wave later the reverse; the ears are drawn out crosswise, the tusks are the two arms of a detector, the trunk has the chirp of two black holes that meet (ever shorter, ever stronger, then quiet). *Almost as fast as light*: everything on the elephant is shorter along its way by sqrt(1 - v²), nothing across it; beside it stands the same elephant at rest at full length. The blue and red, the bow of stars ahead and the trail behind grow with the speed; at rest it is a plain grey elephant. *Time by a black hole*: each clock down the trunk is further behind, the light turns red, in the hourglass legs near the hole less sand has run. In `farther.js`: *Warp drive* (the pleats of the floor and of the trunk get closer ahead, the spring of the tail opens out behind, the ring round the belly does it), *Four-dimensional elephant* (sixteen corners in four dimensions, turned there by one control and brought back by perspective; the ears are the cube folded out flat, in a net that is not a cross), *Sailing on light* (ears as sails that a laser pushes, skull and trunk folded from flat planes like the masts of spacecraft). In `thoughts.js`: *Twin paradox* (one slider, how fast one of them flew, ages the one at home and keeps the traveller young; at nought they are still alike), *Einstein's lift* (the belly is the cabin; in free fall everything in it floats and the ray of light goes straight, on the Earth and on a rocket everything lies on the floor and the ray bends, and from inside nobody can tell which), *Moon and tides* (phases over the back, each ball two balls a little apart; half a head in daylight). In `visitors.js`: *Flying saucer* (the belly is the saucer, legs run out on struts, a beam over a crop circle), *First satellite* (a polished ball whose four aerials are its legs; its ears are the beeps), *Bent space* (an old shop weight on a trampoline: the heavier, the deeper the hollow and the more the ray of light bends; its ears are the pans of a balance, a weight in one and a feather in the other). In `upthere.js`: *Solar eclipse* (the belly is the Sun and one slider moves the Moon across it; corona, flames and diamond come only near totality; nine stages down the trunk), *Mars helicopter* (its ears are the blades of two rotors that turn against each other), *Space elevator* (the trunk goes straight up through its own ears, which are clouds, to a station). In `riddles.js`: *Time machine* (ears are the two discs that turn time, trunk the lever, the ground shows when it has landed), *Through both doors* (the double slit: unseen it goes through two doors and comes out as a wave, with stripes of the right spacing; with a witness it takes one door and is an ordinary elephant). In `proofs.js`: *Moon lander* (the belly is the foil-wrapped lower stage, the trunk the ladder), *Foucault's pendulum* (columns for legs, the trunk holds the wire; the flower on the sand turns by the sine of the latitude, so at the equator not at all, and only the skittles it has reached lie down), *The arrow of time* (a china elephant; one slider from whole to shattered, from behind to the front). Surface names in `pelts.js` and colour names in `relief.js` share one namespace: before publishing compare all older surfaces with the published ones (a new name must not take over an old one). In `experiments.js`: *Light taken apart* (the belly is a prism; each lamp gives the lines of its own gas, and the trunk is the spectrum), *Newton's cradle* (the back is the beam the balls hang from; as many go up as came down), *Butterfly nebula* (the ears are the gas of a dying star, hot inside and red outside). In `pasta.js`, among the food: *The spaghetti test* (an elephant at a table; its trunk comes apart into the pasta it eats; one slider goes from tidy eating to an early computer film with too many arms and an eye too many; no real person, no name). Ears that are held taut (`taut: true`) do not flap. Whatever stands on the floor belongs in `late` before `finish`, or it moves with the pose.

**Endless cubes and pyramids** (`fractal.js`, under Geometry and waves): figures that repeat themselves. *Built from Menger sponges*: the largest cube is as wide as the body and lies exactly in its middle, so a whole sponge shows on the flank; what is left is filled with cubes half as large, down to the skin. *One sponge cut open*: the cut runs across the long diagonal of the cubes, and there the square holes become six-pointed stars. *Cubes, ever smaller* is the same filling without holes. *Sierpinski's pyramids*: four families of planes cut space into tetrahedra and octahedra; only the tetrahedra stay, and in each of them the same again. Ears carry the flat relatives, Sierpinski's carpet and triangle. Holes stop where they would be finer than about 0.7 mm at 100 mm height.

**Balls, bamboo, tiles** (`tilings.js`): *Balls in balls* puts the largest ball that fits into the elephant, then the largest one into what is left, down to about 1.2 mm, all touching; it can be shown cut open. *Bamboo weave* (kagome) has strips in three directions, each over one and under the other, hollow inside, with whole cane at the rims. *Tiles that never repeat* are Penrose's two rhombs, laid out with de Bruijn's five sets of parallel lines; the circles always close because they go around corners of the same level.

**Numbers on the skin** (`patterns.js`, on the page "Geometry and waves"): *Golden angle* winds seeds, cone scales, spines, little flowers or hollows round every limb, each turned by 137.5 degrees against the one before; the angle is a slider, so one can see that no other angle fills the skin as evenly. *Op art* draws squares, dots, waves, rings or cubes as if on balls, and the skin really swells there. *Geodesic dome* spreads points evenly over the skin (every point moves to the middle of its region, seven times), joins neighbours with struts, and puts glass in some of the fields; triangles, six-sided rings or both. Struts and panes never get thinner than about 1.4 mm at the chosen height.

**Your own formula** (`formula.js`, `formulabox.js`): type f(x) = anything and the elephant follows it in one of four ways: cut into layers along the graph, turned on a lathe, hills and valleys, or everything that solves f = 0. The text goes through a small parser of its own and is never run as code. It reads what people write (sin²x, 2x(x+1), |x|, 0,5x, x²+y²=1) and says in plain words what is missing. Values are brought to −1 to 1 first, so that every formula fits every elephant. `level()` cuts off the poles of tan(x) and 1/x.

**Formulas that move**: a formula may contain t, the time, which goes round from 0 to 2π. The page then works out 24 moments with two helpers and plays them in a loop ("Let it move"), which can be saved as a film. For printing, the slider "Moment" chooses one of them. The range of the formula is measured over the whole round, so nothing jumps.

**Posture** (`poses.js`, `posing.js`, `skeleton.js`): when the head turns, the neck swings along and carries it to the side, so that the ears stay clear of the shoulders. A trunk hangs in front of the face and turns with it. `aside()` leads the trunk between the tusks and lets it turn away only below them, in every pose, for every trunk curve and when it is pulled by hand. `freeEars()` in `plan.js` measures where shoulder and legs are in this posture and lets every ear stand off just far enough, with its lower end a little outwards.

**Wardrobe** (`wear.js`, `hats.js`, `wardrobe.js`, tab "Wear"): 84 pieces for eleven places: hats, horns and antlers, glasses, neck, body, legs, feet, trunk, ears, tusks and tail. A tailor measures every elephant first: a hat feels the outline of the head with rays, glasses stand off the skin around each eye, a necklace follows the line round the neck, clothes are a layer over the skin that knows how far along and around a limb it is. That is why they fit every pose, crossing and craft. Each piece has its colours, most clothes a choice of 13 patterns, and sliders for shape and size (`controls()` is the one table for the page and the tests). Blocks, low poly and the jointed puppet cannot wear anything. Surfaces that are cloth carry the number 220 and up as their part, so a click on a hat opens the hats.

**Sharing** (`share.js`): a link holds the whole elephant after its #, packed, about 400 letters. Only what differs from the first elephant is written down; that first elephant is frozen in the file and must never change. Links can come from anybody, so size, depth, numbers and names are checked before anything is built. Whoever opens one gets a copy, and their own draft stays one Undo away.

**To begin with** (`shows.js`): 38 finished elephants on the Start page, one tap each.

**Body shapes** (`builds.js`, under Parts): nine shapes in pictures, a button that mixes new ones, and two sliders, Cartoon and Melt it together. A control is only shown where it changes something.

**Settings** (`dials.js`): one table says what can be set for every craft, for the walking machine and for the bloom: each colour, two to seven sliders, choices. The page is built from it, and so is the check that every setting changes something and leaves a solid that stands. Materials can be given to single parts of a craft. Paint is hidden where it would do nothing. Every material has settings as well: size of its pattern, relief, shine and a colour over it; `nature()` in `stuff.js` measures which of them make sense.

**Bloom** (`works.js`): elephants at the golden angle, each one step further in its walk than the one before. Turned by 137.5° twelve times a second it comes alive on screen; it can be saved as a film.

**Walking machine** (`beest.js`): an elephant of tubes on the legs of Theo Jansen, with the real eleven bars per leg. The same list of tubes gives the solid for printing and the moving picture on screen.

**Paper models** (`paper.js`, under Print): any elephant becomes a mesh of 70 to 420 faces, is cut open into pieces that lie flat without overlaps (the best of 60 tries), gets numbered glue tabs and folds, its own skin as a print, and is packed onto A4 as a PDF. Everything stays inside the area that US Letter has, too.
twisting and melting, the three sliders, "Surprise me" with relatives, shapes to add, cut, overlap, repeat and draw, undo, keeping, print check, 3MF and STL.
**Not yet:** chunks from gallery elephants, brushes, saved styles, own figures.

## The main idea: digital clay that knows what an elephant is

Everything is one soft solid. Parts melt together where they touch, a cut leaves a clean hollow, and the
result is always one closed body that can be printed. On top of that, the parts know what they are: a trunk
is a trunk, with a curve, a length and a thickness, and not just a lump of triangles.

Everything stays editable. A hole made an hour ago can still be moved, because the creator remembers the
steps and not only the result.

## Starting points

1. **A ready elephant** that you reshape: African, Asian, calf, sitting, lying.
2. **Any elephant from the gallery**, as a whole.
3. **Chunks:** heads, trunks, ears, tusks, bodies, legs, tails, saddles, towers, riders, bases, cut from gallery elephants.
4. **An empty table** with simple shapes.

Later: your own photographed figures.

## Three depths, one elephant

| Depth | What you do | For |
| --- | --- | --- |
| Pose | Drag the parts of the elephant | The first minute |
| Build | Add, cut and join shapes and chunks | Making something new |
| Sculpt | Brushes for skin, folds and ornament | Finishing |

You move freely between them; nothing has to be "converted".

### Pose: drag the elephant itself

Point at a part and it lights up. Only the handles that make sense for it appear.

- **Trunk:** drag the tip and the rest follows. Pull past the end to make it longer. Drag the middle to bend it.
  A ring on the trunk makes it thicker or thinner at that spot. One slider curls the tip.
- **Ears:** drag the edge to make them bigger, turn them to spread or fold.
- **Legs:** drag a foot, the knee follows. Feet stick to the floor.
- **Tusks and tail:** the same curve as the trunk.
- **Body and head:** pull a side for longer, fatter, higher.
- **Both sides together** is on by default, with one switch to turn it off.

### Build: add and take away

- Shapes: ball, egg, tube, box, cone, ring, and an outline you draw that gets thickness.
- Each one can **Add**, **Cut** or **Keep only the overlap**.
- **Softness**, from a sharp edge to melted together. This one slider makes the difference between
  machine part and clay.
- Chunks from the gallery work in the same way. A head snaps to the neck, ears snap to the head.
- A list of parts to hide, reorder, copy, mirror and lock.
- Repeat along a line or around the body, for beads, fringes and blankets.

### Sculpt

- Grab, inflate, smooth, flatten, crease.
- Elephant brushes: skin wrinkles, trunk rings, toenails, carved ornament, hammered metal, wood grain.
- Paint a mask to protect what is finished.

## Styles: ways of building, not filters

A filter on one standard elephant would make them all look related. Here a style is a **way of building** that
starts from the same few joints and curves: where the body is, the head, how the trunk runs. The same pose
becomes folded paper, wire, bubbles or a stone block. Tested with one skeleton and sixteen styles:

![Sixteen styles from one skeleton](styles.jpg)

(Made by [styles.py](styles.py). It is a rough test: some of these are not one printable piece yet.)

**Families**

- Soft: clay, balloon, inflated, melted, pebble
- Planes: low poly, folded paper, Art Deco, cubist, crystal
- Pieces: blocks, bubbles, slices, slot together, puzzle, stacked stones
- Lines: one line, wire rings, wire-wound dhokra, basket, scribble
- Open: lattice, bone structure, cells, lace
- Crafts from the gallery: netsuke, Khmer jar, porcelain, carved wood, folk toy, temple relief
- Abstract: monolith, soft abstract with holes, twisted, totem, arches, pure geometry

**Three sliders decide how original it gets**

1. **Likeness**, from a real elephant to only a hint of one. An elephant is still recognised by very little:
   the hanging trunk, large ears, a heavy body on pillars, tusks. Towards the abstract end these signs drop out
   one after another, until one or two are left.
2. **Exaggeration**: a trunk three times as long, ears like sails, a body like a ball.
3. **Order or chance**, from strict and symmetrical to wild.

**Mixing.** Each part can have its own style: a stone body with a wire trunk, a porcelain head on blocks.

**Surprise me.** Nine new elephants at a time. Pick one and get nine relatives of it, or lock what you like
(this trunk, these ears) and roll the rest. It looks at what you made before and stays away from repeats.

**Your own style.** The settings of any elephant can be saved as a style and used on another one.

## Printing is watched all the time

- Thin places turn orange while you work, with a button to thicken them.
- A small mark shows the balance: will it stand, or tip over?
- Flat feet, estimated size, weight and overhangs.
- Optional: hollow, or split into parts with pegs for a small printer.
- The same 3MF and STL export as the gallery.

## Keeping things

- Unlimited undo, saved automatically in the browser, and as a file.
- "My creations" in the gallery, with the same light and paper.
- Chunks bring their credits along. Three gallery scans are CC BY-SA: work that uses them must be shared
  under the same licence, and the creator says so.

## How it works inside

- Shapes, parts and chunks are stored as distance fields. Joining, cutting and melting are simple there,
  and the surface is always closed.
- Trunk, tusks and tail are curves with a thickness along them; legs have joints.
- While dragging, a coarse version is shown at once; the fine one follows when the hand stops.
- At 10 cm height the finest detail is about 0.3 mm, a little finer than a 0.4 mm nozzle prints.
- It runs in the visitor's browser, without a server and without cost. Pose and simple building on a phone,
  sculpting on a computer.

## Order of work

1. **Playground:** one skeleton to pose, the first eight styles with the three sliders and "Surprise me",
   shapes to add, cut and melt, undo, save, print check, export.
2. **Chunks:** 20 to 30 good parts from gallery elephants, with snapping.
3. **Sculpt**, more styles, mixing styles per part.
4. **Own figures** as starting points, and creations in the gallery.

## Risks

- Dragging must feel immediate. This is the first thing to prove, in step 1.
- AI-made gallery elephants are softer in detail than scans, so chunks are picked by hand.
- Loose pieces: bubbles, slices and wire must be joined to one printable body. The creator adds the links itself.
- Too many buttons would spoil it. A part shows its own few controls and nothing else.

## Christmas Eve, home alone

Four scenes in `trapnight.js`, in the spirit of a well-known Christmas comedy (the owner's wish: to be recognised without a logo). The famous moments do the work, everything is our own design: no names, no logo, no actor's face. `aaaah` (feet on the cheeks, two burglars at the window), `paintcans` (the stairs), `traphouse` (brick house in the snow, shadows dancing, treehouse on the trunk), `burglars` (back to back in fairy lights). Heads `yell`, `crook` and `gable` in `skulls.js`; `other` and `figure` put more elephants in a scene. A recipe can say from where it wants to be seen: `view: [x, y, z]`.
