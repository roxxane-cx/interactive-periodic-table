import urllib.request
import json
import re

req = urllib.request.urlopen("https://raw.githubusercontent.com/Bowserinator/Periodic-Table-JSON/master/periodic-table-lookup.json")
lookup = json.loads(req.read().decode())
order = lookup["order"]

# Curated metadata dictionary for rich facts, uses, and spectral colors
ELEMENT_DETAILS = {
    1: {
        "funFacts": [
            "Hydrogen makes up roughly 75% of the elemental mass of the universe.",
            "It is the only element that can exist without any neutrons in its nucleus (Protium).",
            "Liquid hydrogen has the lowest density of any liquid known to science."
        ],
        "everydayUses": ["Rocket propulsion fuel", "Ammonia fertilizer production", "Fuel cells for zero-emission vehicles"],
        "spectralHex": "#E066FF"
    },
    2: {
        "funFacts": [
            "Helium was discovered on the Sun via spectroscopy before it was found on Earth.",
            "It remains liquid even down to absolute zero under normal atmospheric pressure.",
            "Superfluid helium-4 can climb over the walls of its container due to zero viscosity."
        ],
        "everydayUses": ["Party balloons and airships", "Cooling superconducting magnets in MRI machines", "Deep-sea diving breathing gas mixtures"],
        "spectralHex": "#FFE4B5"
    },
    3: {
        "funFacts": [
            "Lithium is the least dense solid element—it can easily float on water or kerosene.",
            "It is so soft that it can be sliced with an ordinary butter knife.",
            "It was one of the three elements created in the first three minutes of the Big Bang."
        ],
        "everydayUses": ["Rechargeable batteries in smartphones and EVs", "Psychiatric medication for mood stabilization", "Heat-resistant glass and ceramics"],
        "spectralHex": "#FF1744"
    },
    4: {
        "funFacts": [
            "Beryllium compounds taste sweet, giving it the archaic name 'Glucinium', though they are highly toxic.",
            "The James Webb Space Telescope's 18 primary hexagonal mirrors are crafted from gold-plated beryllium.",
            "It is virtually transparent to X-rays, making it the ideal window material for X-ray tubes."
        ],
        "everydayUses": ["Aerospace mirrors and satellite structures", "X-ray tube beam windows", "Non-sparking copper-beryllium safety tools"],
        "spectralHex": "#ECEFF1"
    },
    5: {
        "funFacts": [
            "Boron burns with a brilliant, supernatural-looking bright green flame.",
            "Boron nitride forms nanotubes and cubic crystals that rival diamond in hardness.",
            "It is an essential trace nutrient for plant cell wall formation."
        ],
        "everydayUses": ["Thermal-shock resistant Pyrex glassware", "Silly Putty viscoelastic polymer", "Detergents and flame retardants"],
        "spectralHex": "#00E676"
    },
    6: {
        "funFacts": [
            "Carbon forms more chemical compounds than all other elements combined.",
            "Diamond and graphite are both pure carbon, yet one is transparent and extremely hard, while the other is opaque and soft.",
            "Graphene, a single-atom-thick sheet of carbon, is 200 times stronger than steel."
        ],
        "everydayUses": ["Graphite pencil leads and lubricants", "Carbon fiber composites for aircraft and bicycles", "Steel production and organic chemistry backbone"],
        "spectralHex": "#757575"
    },
    7: {
        "funFacts": [
            "Nitrogen gas makes up roughly 78% of Earth's atmosphere.",
            "Liquid nitrogen boils at -196°C (-320°F) and instantly flash-freezes biological tissue.",
            "The triple covalent bond in N₂ is one of the strongest bonds in chemistry, making nitrogen gas very inert."
        ],
        "everydayUses": ["Cryogenic preservation and culinary flash-freezing", "Inert atmosphere packaging for potato chips and foods", "Haber-Bosch synthetic nitrogen fertilizers"],
        "spectralHex": "#7C4DFF"
    },
    8: {
        "funFacts": [
            "Liquid and solid oxygen are pale sky-blue and noticeably paramagnetic (attracted to magnets).",
            "Oxygen accounts for about 21% of Earth's air and nearly 50% of Earth's crust by mass.",
            "Deep in the upper atmosphere, oxygen forms the ozone layer (O₃) that blocks lethal ultraviolet radiation."
        ],
        "everydayUses": ["Medical oxygen respirators in hospitals", "Steelmaking blast furnaces", "Rocket propellant oxidizer"],
        "spectralHex": "#80D8FF"
    },
    9: {
        "funFacts": [
            "Fluorine is the most electronegative and chemically reactive of all elements.",
            "It can react violently with almost all organic and inorganic substances, even glass and water.",
            "Fluoride strengthens tooth enamel by converting hydroxyapatite into fluoroapatite."
        ],
        "everydayUses": ["Fluoride toothpaste and municipal water fluoridation", "Teflon non-stick coatings (polytetrafluoroethylene)", "Refrigerant gases and pharmaceuticals"],
        "spectralHex": "#FFF59D"
    },
    10: {
        "funFacts": [
            "Neon produces the most intense light discharge of any rare gas at normal voltages.",
            "True neon lighting glows strictly reddish-orange; other neon sign colors use argon, mercury, or phosphor coatings.",
            "Neon has zero known stable chemical compounds."
        ],
        "everydayUses": ["Iconic glowing neon signs and architectural displays", "High-voltage surge arrestors and testers", "Cryogenic refrigerant (over 40 times more refrigerating capacity per unit volume than liquid helium)"],
        "spectralHex": "#FF3D00"
    },
    11: {
        "funFacts": [
            "Pure elemental sodium is a shiny metal that reacts explosively with water to produce hydrogen gas and fire.",
            "Sodium vapor streetlights emit an efficient, distinctive warm golden-yellow double glow (589 nm).",
            "Essential for nerve impulse transmission and osmotic balance in the human body."
        ],
        "everydayUses": ["Table salt (NaCl) seasoning and preservative", "High-pressure street lighting", "Liquid sodium coolant in fast nuclear reactors"],
        "spectralHex": "#FFD600"
    },
    12: {
        "funFacts": [
            "Magnesium burns with an intensely bright white flame that can temporarily blind the naked eye.",
            "It sits at the central coordinating core of every chlorophyll molecule, enabling plant photosynthesis.",
            "It is the eighth most abundant element in the Earth's crust and third most dissolved in seawater."
        ],
        "everydayUses": ["Lightweight structural alloys for laptops and race cars", "Fireworks, distress flares, and sparklers", "Antacids (Milk of Magnesia) and Epsom salts"],
        "spectralHex": "#FFFFFF"
    },
    13: {
        "funFacts": [
            "Aluminum is the most abundant metal in Earth's crust (approx 8% by weight).",
            "In the 19th century, pure aluminum was rarer and more valuable than gold; Napoleon III served honored guests on aluminum plates.",
            "It instantly forms an invisible, self-healing oxide layer that shields it from corrosion."
        ],
        "everydayUses": ["Beverage cans and kitchen aluminum foil", "Aircraft frames and automotive body panels", "High-voltage electrical transmission power lines"],
        "spectralHex": "#CFD8DC"
    },
    14: {
        "funFacts": [
            "Silicon is the backbone of modern electronics and computing (Silicon Valley).",
            "It is the second most abundant element in Earth's crust after oxygen, mainly as quartz (SiO₂).",
            "Silicon carbide is used as a synthetic diamond substitute (moissanite) and heavy industrial abrasive."
        ],
        "everydayUses": ["Semiconductor microchips and solar photovoltaic cells", "Silicone sealants, cookware, and medical implants", "Glass, concrete, and ceramic manufacturing"],
        "spectralHex": "#90A4AE"
    },
    15: {
        "funFacts": [
            "White phosphorus glows eerily in the dark in air due to chemiluminescence, which gave it its Greek name meaning 'Light-Bearer'.",
            "Henning Brand discovered phosphorus in 1669 while boiling hundreds of liters of human urine in search of the Philosopher's Stone.",
            "Phosphorus forms the phosphate backbone that holds the DNA double helix together."
        ],
        "everydayUses": ["Safety match strike strips (red phosphorus)", "Agricultural phosphate fertilizers", "DNA, RNA, and cellular ATP energy carrier"],
        "spectralHex": "#FF7043"
    },
    16: {
        "funFacts": [
            "Sulfur crystals are bright lemon-yellow, but it burns with an ethereal royal blue flame.",
            "Historical alchemists called it 'brimstone', meaning burning stone.",
            "Sulfur compounds give onions, garlic, skunk spray, and rotten eggs their pungent scents."
        ],
        "everydayUses": ["Sulfuric acid production (the world's most manufactured chemical)", "Vulcanization of rubber for vehicle tires", "Fungicides and gunpowder"],
        "spectralHex": "#2979FF"
    },
    17: {
        "funFacts": [
            "Chlorine is a choking greenish-yellow gas that is 2.5 times denser than air.",
            "It was the first chemical weapon used on a large scale in World War I at the Second Battle of Ypres.",
            "Despite its toxicity, chloride ions are vital for human stomach acid (HCl) and cellular fluid balance."
        ],
        "everydayUses": ["Drinking water purification and swimming pool sanitation", "Polyvinyl chloride (PVC) plumbing pipes", "Household bleach (sodium hypochlorite) and disinfectants"],
        "spectralHex": "#B2FF59"
    },
    18: {
        "funFacts": [
            "Argon's name comes from the Greek word 'argos', meaning lazy or inactive, due to its chemical inertness.",
            "It is the third most abundant gas in Earth's atmosphere (~0.93%), far more common than carbon dioxide.",
            "Argon produces a serene violet-blue lavender glow when excited in a discharge tube."
        ],
        "everydayUses": ["Shielding gas for TIG and MIG arc welding", "Inert filling inside double-pane insulated windows", "Preserving historical documents (e.g. the US Declaration of Independence) and museum relics"],
        "spectralHex": "#B388FF"
    },
    19: {
        "funFacts": [
            "Potassium is so reactive that it burns with a pretty lilac flame and reacts vigorously with water or ice.",
            "Bananas are famously potassium-rich and contain tiny traces of naturally occurring radioactive potassium-40.",
            "Potassium ions are fundamental to firing nerve impulses and regulating heartbeats."
        ],
        "everydayUses": ["Potash fertilizers for agricultural crop yields", "Potassium hydroxide (KOH) liquid soaps", "Salt substitute for low-sodium diets"],
        "spectralHex": "#EA80FC"
    },
    20: {
        "funFacts": [
            "Calcium is the fifth most abundant element in Earth's crust and the most abundant metal in the human body.",
            "Limestone, marble, chalk, pearls, and seashells are all made mostly of calcium carbonate (CaCO₃).",
            "Pure elemental calcium metal reacts steadily with water, bubbling off hydrogen gas."
        ],
        "everydayUses": ["Portland cement and concrete construction", "Dietary supplements for strong bones and teeth", "Deoxidizer in metallurgical refining"],
        "spectralHex": "#FF6D00"
    },
    21: {
        "funFacts": [
            "Scandium was predicted by Mendeleev as 'eka-boron' before its discovery in Scandinavian minerals.",
            "Adding just 0.1% to 0.5% scandium to aluminum creates alloys with extraordinary strength and weldability.",
            "Scandium iodide added to mercury-vapor lamps produces light with a spectrum closely matching natural sunlight."
        ],
        "everydayUses": ["High-performance baseball bats and bicycle frames", "Metal halide stadium lighting", "Aerospace components and MiG fighter airframes"],
        "spectralHex": "#B0BEC5"
    },
    22: {
        "funFacts": [
            "Titanium is as strong as steel but roughly 45% lighter, with exceptional resistance to corrosion.",
            "It is biocompatible and osseointegrates, meaning human bone tissue grows directly into titanium implants.",
            "Titanium dioxide (TiO₂) is the brightest white pigment known and is used in nearly all white paints, sunscreens, and frosting."
        ],
        "everydayUses": ["White pigment in paints, plastics, and sunscreen", "Medical orthopedic joint replacements and dental implants", "Jet engines, spacecraft, and submarine hulls"],
        "spectralHex": "#ECEFF1"
    },
    23: {
        "funFacts": [
            "Named after Vanadís, the Old Norse goddess of beauty and fertility, because of its gorgeously colorful chemical solutions.",
            "Henry Ford used vanadium steel in the Model T to make it lighter, stronger, and more durable than competitors.",
            "Certain marine creatures like sea squirts concentrate vanadium in their blood to levels 10 million times higher than surrounding seawater."
        ],
        "everydayUses": ["High-strength steel wrenches and structural alloys", "Vanadium redox flow batteries for large-scale grid storage", "Catalyst in sulfuric acid manufacturing"],
        "spectralHex": "#78909C"
    },
    24: {
        "funFacts": [
            "Chromium derives its name from the Greek 'chroma' (color) because of the vibrant spectrum of its salts.",
            "The dazzling green of emeralds and the deep red of rubies are both caused by chromium impurities.",
            "Stainless steel owes its rustproof nature to at least 10.5% chromium content, which forms an invisible protective oxide."
        ],
        "everydayUses": ["Chrome plating on car trims and faucets", "Stainless steel cutlery and appliances", "Nichrome heating elements in toasters"],
        "spectralHex": "#80CBC4"
    },
    25: {
        "funFacts": [
            "Manganese is essential for human bone metabolism and the oxygen-evolving complex in photosynthesis.",
            "Massive fields of potato-sized manganese nodules carpet vast areas of the deep abyssal ocean floor.",
            "Potassium permanganate (KMnO₄) is a dark violet disinfectant that turns brown upon oxidation."
        ],
        "everydayUses": ["De-sulfurizing and hardening steel alloys", "Alkaline AA/AAA batteries (manganese dioxide)", "Aluminum beverage can hardening"],
        "spectralHex": "#CE93D8"
    },
    26: {
        "funFacts": [
            "Iron is the most abundant element by mass of planet Earth, forming the lion's share of our planet's molten core.",
            "Hemoglobin uses an iron atom at its center to bind and carry oxygen throughout our bloodstream.",
            "Mars is known as the 'Red Planet' because its surface is coated in oxidized iron (rust)."
        ],
        "everydayUses": ["Structural steel for buildings, bridges, and ships", "Cast iron cookware", "Magnetic cores in electric motors and transformers"],
        "spectralHex": "#FF8F00"
    },
    27: {
        "funFacts": [
            "Cobalt was named after 'kobold', a mischievous goblin in German folklore blamed by miners for poisonous arsenic fumes.",
            "Cobalt-60 is an intense gamma-ray emitter used for cancer radiotherapy and food sterilization.",
            "Cobalt blue pigments have been prized in ceramics and stained glass since ancient Egyptian times."
        ],
        "everydayUses": ["Lithium-ion battery cathodes in electric cars", "Cobalt-based superalloys in jet turbine blades", "Vibrant blue stained glass and ceramic glazes"],
        "spectralHex": "#1E88E5"
    },
    28: {
        "funFacts": [
            "Earth's inner core is believed to consist of an alloy of roughly 80% iron and 20% nickel.",
            "Nickel is naturally ferromagnetic at room temperature, along with iron and cobalt.",
            "The US 5-cent 'nickel' coin is actually composed of 75% copper and only 25% nickel."
        ],
        "everydayUses": ["Stainless steel alloy component", "Rechargeable nickel-metal hydride (NiMH) batteries", "Electroplating and corrosion-resistant marine valves"],
        "spectralHex": "#81C784"
    },
    29: {
        "funFacts": [
            "Copper was the first metal ever manipulated and smelted by prehistoric humans over 10,000 years ago.",
            "It has natural antimicrobial properties: bacteria, viruses, and yeasts die within minutes on copper surfaces.",
            "The Statue of Liberty is covered in a copper skin only 2.4 mm thick that weathered from reddish-brown to green verdigris."
        ],
        "everydayUses": ["Electrical wiring and telecommunication cables", "Household water plumbing pipes and fittings", "Brass and bronze decorative alloys and musical instruments"],
        "spectralHex": "#00BFA5"
    },
    30: {
        "funFacts": [
            "Zinc has been used for centuries to make brass, an alloy of zinc and copper.",
            "Galvanizing steel with a thin zinc coating protects it sacrificially against rust and atmospheric corrosion.",
            "Zinc is critical for the human immune system and the sense of smell and taste."
        ],
        "everydayUses": ["Galvanized steel for roofing and guardrails", "Die-cast parts for automotive hardware", "Sunscreen (zinc oxide) and cold lozenge supplements"],
        "spectralHex": "#76FF03"
    },
    31: {
        "funFacts": [
            "Gallium melts at 29.76°C (85.57°F), meaning a solid lump will melt directly in your warm hand.",
            "Unlike most substances, gallium expands by 3.1% when it solidifies, similar to water freezing into ice.",
            "It wets glass and porcelain, creating brilliant mirror-like surfaces."
        ],
        "everydayUses": ["Gallium nitride (GaN) fast-charging power bricks", "Blue and violet semiconductor LEDs and lasers", "High-temperature thermometers"],
        "spectralHex": "#40C4FF"
    },
    32: {
        "funFacts": [
            "Germanium was predicted by Dmitri Mendeleev in 1869 as 'eka-silicon' and discovered in Germany in 1886.",
            "The very first solid-state transistor, invented at Bell Labs in 1947, was made of germanium.",
            "Germanium is transparent to wide-angle infrared light, making it invaluable for thermal night-vision optics."
        ],
        "everydayUses": ["Thermal imaging lenses and FLIR night-vision cameras", "Fiber-optic communication cores", "Polymerization catalyst for PET plastics"],
        "spectralHex": "#90A4AE"
    },
    33: {
        "funFacts": [
            "Arsenic was historically dubbed the 'King of Poisons' and 'Inheritance Powder' because it was tasteless and odorless in food.",
            "Gallium arsenide (GaAs) is a high-speed semiconductor that processes electrons faster than silicon.",
            "Victorian green wallpapers used copper arsenite (Scheele's green), which accidentally poisoned household occupants."
        ],
        "everydayUses": ["High-efficiency gallium arsenide solar cells on space probes", "Wood preservative in pressure-treated lumber (chromated copper arsenate)", "Laser diodes in optical communications"],
        "spectralHex": "#536DFE"
    },
    34: {
        "funFacts": [
            "Selenium is photoelectric: its electrical conductivity increases dramatically when exposed to light.",
            "Named after Selene, the Greek goddess of the Moon, to complement tellurium (named after Earth).",
            "Brazil nuts are the richest dietary source of selenium on Earth."
        ],
        "everydayUses": ["Ruby-red colored glass manufacturing and glass decolorizing", "Photoreceptors in vintage photocopiers and laser printers", "Anti-dandruff shampoos (selenium sulfide)"],
        "spectralHex": "#00B0FF"
    },
    35: {
        "funFacts": [
            "Bromine is one of only two elements on the periodic table that are liquids at room temperature (the other being mercury).",
            "Its reddish-brown liquid readily evaporates into a dense, pungent, toxic vapor that burns the respiratory tract.",
            "Its name comes from the Greek 'bromos', which translates to 'stench'."
        ],
        "everydayUses": ["Flame retardants in consumer electronics and mattresses", "Water purification and spa sanitizers", "Silver bromide light-sensitive emulsions in film photography"],
        "spectralHex": "#B71C1C"
    },
    36: {
        "funFacts": [
            "From 1960 to 1983, the international standard meter was officially defined based on the orange-red spectral line of krypton-86.",
            "Krypton produces an intense, bright white discharge light useful in high-speed flash photography.",
            "Superman's fictional home planet Krypton was named after this element."
        ],
        "everydayUses": ["Energy-efficient double-pane window thermal insulation", "High-speed strobe flashes for airport runway approach lights", "Excimer lasers used in eye surgery"],
        "spectralHex": "#CE93D8"
    },
    37: {
        "funFacts": [
            "Rubidium ignites spontaneously in air and reacts violently with ice even down to -100°C.",
            "Rubidium-87 was used to create the very first Bose-Einstein condensate in 1995, winning the Nobel Prize.",
            "Its name derives from the Latin 'rubidus' (deepest red) for its distinctive dark red spectral emission lines."
        ],
        "everydayUses": ["Atomic clocks for GPS satellite navigation", "Photocells and vacuum tube getter systems", "Laser cooling experiments in quantum physics"],
        "spectralHex": "#D500F9"
    },
    38: {
        "funFacts": [
            "Strontium salts produce the vivid, brilliant crimson red color in fireworks and emergency highway flares.",
            "Strontium-90 is a dangerous radioactive byproduct of nuclear fallout that mimics calcium and settles into human bones.",
            "Modern strontium optical lattice atomic clocks lose less than one second in 15 billion years."
        ],
        "everydayUses": ["Brilliant red fireworks and distress flares", "Ultra-accurate optical atomic clocks", "Ferrite ceramic magnets for speakers and toys"],
        "spectralHex": "#FF1744"
    },
    39: {
        "funFacts": [
            "Named after the small Swedish village of Ytterby, which gave its name to four different elements (Yttrium, Terbium, Erbium, Ytterbium).",
            "Yttrium-aluminum-garnet (YAG) crystals are the standard active medium in commercial high-power industrial lasers.",
            "Yttrium barium copper oxide (YBCO) was the first high-temperature superconductor found to work above liquid nitrogen temperatures."
        ],
        "everydayUses": ["Nd:YAG medical and industrial cutting lasers", "Red phosphors in retro color television cathode-ray tubes", "Spark plugs and high-temperature ceramic coatings"],
        "spectralHex": "#B0BEC5"
    },
    40: {
        "funFacts": [
            "Zirconium has an exceptionally low neutron-absorption cross-section, making it the ideal cladding for nuclear reactor fuel rods.",
            "Cubic zirconia (ZrO₂) is synthesized as a popular, inexpensive gemstone simulant of diamond.",
            "Zircon crystals found in Western Australia are over 4.4 billion years old—the oldest fragments of Earth's crust ever found."
        ],
        "everydayUses": ["Nuclear fuel rod cladding tubes", "Cubic zirconia jewelry and dental crowns", "High-temperature refractory foundry crucibles"],
        "spectralHex": "#FFFFFF"
    },
    41: {
        "funFacts": [
            "Niobium becomes a superconductor at 9.2 Kelvin, the highest critical temperature among elemental metals.",
            "It was originally called 'Columbium' in the United States, named after Columbia.",
            "Niobium anodizes into a stunning spectrum of rainbow interference colors without any dye or pigment."
        ],
        "everydayUses": ["Superconducting magnets in MRI scanners and the Large Hadron Collider", "High-strength low-alloy structural steel for bridges and gas pipelines", "Hypoallergenic anodized body jewelry"],
        "spectralHex": "#78909C"
    },
    42: {
        "funFacts": [
            "Molybdenum has one of the highest melting points of all metals (2,623°C / 4,753°F).",
            "During World War I, Germany used molybdenum steel to build the armor of the formidable 'Big Bertha' siege howitzers.",
            "Molybdenum is an essential trace micronutrient for almost all living organisms, anchoring the nitrogenase enzyme."
        ],
        "everydayUses": ["High-temperature superalloys for aerospace engines", "Molybdenum disulfide (MoS₂) extreme-pressure solid lubricant", "Petroleum refining hydrodesulfurization catalysts"],
        "spectralHex": "#CFD8DC"
    },
    43: {
        "funFacts": [
            "Technetium was the very first artificially synthesized element in 1937, hence its Greek name meaning 'artificial'.",
            "It has no stable isotopes, making it the lightest element with only radioactive forms.",
            "Technetium-99m is the workhorse of nuclear medicine, used in tens of millions of diagnostic medical scans every year."
        ],
        "everydayUses": ["Technetium-99m radioactive medical diagnostic imaging (SPECT)", "Nuclear medicine organ scanning", "Scientific radiation calibration standards"],
        "spectralHex": "#B0BEC5"
    },
    44: {
        "funFacts": [
            "Named after Ruthenia, the Latin word for Russia, where it was discovered in platinum ores from the Ural Mountains.",
            "Ruthenium is one of the most effective hardeners when alloyed with platinum and palladium.",
            "Ruthenium-based Grubbs' catalysts won the 2005 Nobel Prize in Chemistry for olefin metathesis."
        ],
        "everydayUses": ["Wear-resistant electrical contacts and chip resistors", "Grubbs' olefin metathesis catalysts in pharmaceutical synthesis", "Hard disk drive recording heads"],
        "spectralHex": "#90A4AE"
    },
    45: {
        "funFacts": [
            "Rhodium is one of the rarest and most expensive precious metals on Earth, often trading at multiple times the price of gold.",
            "It is extraordinarily reflective and resistant to corrosion and tarnishing.",
            "Three-way catalytic converters in gasoline cars use rhodium to reduce smog-causing nitrogen oxides into harmless nitrogen."
        ],
        "everydayUses": ["Automotive three-way catalytic converters", "Electroplating shiny white finishes on white gold jewelry and silverware", "High-intensity optical searchlight mirrors"],
        "spectralHex": "#ECEFF1"
    },
    46: {
        "funFacts": [
            "Palladium can absorb up to 900 times its own volume of hydrogen gas at room temperature, behaving like a metallic hydrogen sponge.",
            "Named after the newly discovered asteroid Pallas, which itself was named after the Greek goddess of wisdom Pallas Athena.",
            "Essential for the palladium-catalyzed cross-coupling reactions that won the 2010 Nobel Prize in Chemistry."
        ],
        "everydayUses": ["Vehicle catalytic converters to convert carbon monoxide into CO₂", "Fine jewelry and wedding bands (white gold alloy)", "Multi-layer ceramic capacitors in mobile phones"],
        "spectralHex": "#B0BEC5"
    },
    47: {
        "funFacts": [
            "Silver has the highest electrical conductivity, thermal conductivity, and optical reflectivity of any known metal.",
            "The chemical symbol 'Ag' comes from the Latin 'argentum', derived from the Indo-European root for 'shiny' or 'white'.",
            "Silver ions destroy bacterial cell membranes, giving silver silverware and medical dressings natural antibacterial power."
        ],
        "everydayUses": ["Solar panel photovoltaic conductive paste", "Sterling silver jewelry, silverware, and bullion coins", "Antibacterial wound dressings and water filters"],
        "spectralHex": "#E0E0E0"
    },
    48: {
        "funFacts": [
            "Cadmium was discovered in 1817 as an impurity in zinc carbonate (calamine).",
            "Cadmium pigments provide artists with legendary brilliant yellows, oranges, and deep reds beloved by Monet and Van Gogh.",
            "Due to heavy metal toxicity and environmental accumulation, its use in consumer electronics has been strictly phased out."
        ],
        "everydayUses": ["Cadmium yellow and orange oil paint pigments", "Nuclear reactor neutron-absorbing control rods", "Corrosion-resistant plating for aircraft fasteners"],
        "spectralHex": "#FFEA00"
    },
    49: {
        "funFacts": [
            "When a bar of indium is bent, it gives off a distinct, audible high-pitched crackling sound called the 'tin cry'.",
            "Indium tin oxide (ITO) is optically transparent yet electrically conductive, forming the touchscreen on your smartphone.",
            "Indium remains ductile and malleable even at cryogenic temperatures near absolute zero."
        ],
        "everydayUses": ["Transparent conductive electrode coatings for smartphone touchscreens and OLED displays", "Low-melting thermal interface alloys (liquid metal thermal paste)", "High-vacuum hermetic cryogenic seals"],
        "spectralHex": "#3D5AFE"
    },
    50: {
        "funFacts": [
            "Pure tin undergoes an allotropic transformation below 13.2°C called 'tin pest', crumbling from shiny ductile metal into a dull gray powder.",
            "Bronze, the alloy that gave rise to the Bronze Age 5,000 years ago, is composed of copper mixed with tin.",
            "Tin cans are actually steel cans coated with an ultrathin protective layer of tin to prevent rusting."
        ],
        "everydayUses": ["Lead-free electronics solder", "Tinplate steel food and beverage preservation cans", "Float glass manufacturing baths for perfectly flat window panes"],
        "spectralHex": "#CFD8DC"
    },
    51: {
        "funFacts": [
            "Antimony and its compounds have been used in cosmetic kohl eye makeup since ancient Egyptian times (approx 3100 BC).",
            "Like water, bismuth, and gallium, antimony expands slightly as it solidifies from a liquid.",
            "Alchemists associated antimony with the grey wolf because it consumed all other base metals when alloyed."
        ],
        "everydayUses": ["Flame retardant synergist (antimony trioxide) in plastics and textiles", "Hardener for lead-acid automotive battery plates", "Infrared optical detectors and diode semiconductors"],
        "spectralHex": "#80D8FF"
    },
    52: {
        "funFacts": [
            "Exposure to tiny amounts of tellurium causes 'tellurium breath', an intense garlic-like body odor that can linger for months.",
            "Cadmium telluride (CdTe) thin-film solar panels represent one of the most efficient commercial alternatives to silicon.",
            "It is one of the few elements that readily forms chemical compounds with gold (such as calaverite)."
        ],
        "everydayUses": ["Cadmium telluride (CdTe) utility-scale solar panels", "Thermoelectric cooling modules (bismuth telluride)", "Rewritable optical discs (CD-RW, DVD-RW) phase-change layer"],
        "spectralHex": "#00E5FF"
    },
    53: {
        "funFacts": [
            "When heated gently, solid iodine sublimes directly into a gorgeous, thick deep-violet vapor.",
            "Iodine is an essential micronutrient for the thyroid gland to produce hormones like thyroxine; deficiency causes goiters.",
            "Table salt is widely 'iodized' with potassium iodate to eliminate iodine deficiency worldwide."
        ],
        "everydayUses": ["Iodized table salt to prevent goiters and thyroid disorders", "Povidone-iodine topical antiseptic for surgical sterilization", "X-ray radiocontrast agents for CT scans"],
        "spectralHex": "#AA00FF"
    },
    54: {
        "funFacts": [
            "Xenon glows with a striking sky-blue discharge that closely simulates daylight when electric current passes through it.",
            "It was the first noble gas ever forced to form a chemical compound (synthesized by Neil Bartlett in 1962 as XePtF₆).",
            "Deep space probes like NASA's Dawn spacecraft use xenon gas as propellant for high-efficiency ion thruster engines."
        ],
        "everydayUses": ["Ion propulsion thruster fuel for deep-space satellites", "High-intensity xenon arc headlamps and cinema projectors", "General neuroprotective medical anesthetic"],
        "spectralHex": "#00E5FF"
    },
    55: {
        "funFacts": [
            "Cesium is a golden-silvery metal that melts at 28.5°C (83.3°F), just below human body temperature.",
            "The international definition of the SI second has been anchored since 1967 to 9,192,631,770 vibrations of the cesium-133 atom.",
            "Cesium is the most electropositive and softest of all stable metallic elements."
        ],
        "everydayUses": ["Primary cesium beam atomic clocks defining international UTC time", "Drilling fluids for high-pressure oil and gas exploration (cesium formate)", "Photoelectric cells and night vision multiplier tubes"],
        "spectralHex": "#2979FF"
    },
    56: {
        "funFacts": [
            "Barium burns with a bright apple-green flame, making its salts a staple in festive fireworks.",
            "Barium sulfate is completely non-toxic because it is so insoluble that human digestive juices cannot dissolve it.",
            "Barium 'getters' are flashed inside glass electronic vacuum tubes to scavenge the last traces of oxygen and moisture."
        ],
        "everydayUses": ["Medical 'barium swallow' radiocontrast meals for gastrointestinal X-rays", "Green pyrotechnic fireworks and flares", "Dense barium sulfate weighting mud for petroleum drilling wells"],
        "spectralHex": "#76FF03"
    },
    57: {
        "funFacts": [
            "Lanthanum gives its name to the 15-member lanthanide series of rare earth elements.",
            "Its name comes from the Greek 'lanthanein', meaning 'to lie hidden', as it hid unnoticed inside cerium ores.",
            "Lanthanum glass has a very high refractive index and low dispersion, making it essential for high-end camera lenses."
        ],
        "everydayUses": ["High-refraction optical glass for DSLR camera lenses", "Hydrogen storage sponge alloys in hybrid vehicle batteries", "Mischmetal flint in cigarette lighters and torches"],
        "spectralHex": "#B0BEC5"
    },
    58: {
        "funFacts": [
            "Cerium is the most abundant of all the rare earth elements, more common in Earth's crust than copper or lead.",
            "Named after the dwarf planet Ceres, which was discovered just two years prior in 1801.",
            "Cerium oxide (CeO₂) is an outstanding optical polishing agent, used to polish glass telescope mirrors to atomic smoothness."
        ],
        "everydayUses": ["Cerium oxide precision glass polishing powder", "Automotive catalytic converter oxygen storage promoter", "Ferrocerium sparking fire-striker flints"],
        "spectralHex": "#B0BEC5"
    },
    59: {
        "funFacts": [
            "Praseodymium means 'green twin' in Greek, so named because its salts are emerald green and it was isolated from didymium.",
            "When alloyed with neodymium, it creates the world's strongest permanent magnets.",
            "Didymium glass containing praseodymium absorbs yellow sodium flare light, protecting glassblowers' eyes."
        ],
        "everydayUses": ["Didymium protective goggles for glassblowers and welders", "High-strength permanent magnets for wind turbines and EVs", "Yellow-green ceramic tile and glassware pigments"],
        "spectralHex": "#81C784"
    },
    60: {
        "funFacts": [
            "Neodymium magnets (NdFeB) are the strongest permanent commercial magnets on Earth, capable of lifting thousands of times their own weight.",
            "Neodymium glass filters out yellow light, enhancing color contrast in photographic lenses and art displays.",
            "Discovered in 1885 by Carl Auer von Welsbach, its name means 'new twin'."
        ],
        "everydayUses": ["Powerful permanent magnets in EV traction motors and wind generators", "Miniature speaker drivers in headphones and smartphones", "Nd:YAG laser surgery and laser rangefinders"],
        "spectralHex": "#BA68C8"
    },
    61: {
        "funFacts": [
            "Promethium is the only rare-earth lanthanide that is entirely radioactive with no stable isotopes.",
            "Named after Prometheus, the Greek Titan who stole fire from Mount Olympus and gifted it to humanity.",
            "Promethium-147 decays by beta emission, powering miniature atomic batteries that run for decades without recharging."
        ],
        "everydayUses": ["Luminous dials for military aircraft instrumentation", "Miniature long-life nuclear battery power sources", "Industrial thickness measurement gauges for sheets of metal and plastic"],
        "spectralHex": "#B0BEC5"
    },
    62: {
        "funFacts": [
            "Samarium was the first chemical element named after a real living person: the Russian mining official Colonel Samarsky-Bykhovets.",
            "Samarium-cobalt (SmCo) magnets retain their high magnetic strength at elevated temperatures up to 550°C where neodymium magnets fail.",
            "Samarium-153 is used in oncology to relieve bone pain caused by metastatic cancer."
        ],
        "everydayUses": ["High-temperature samarium-cobalt permanent magnets in military aircraft", "Samarium-153 radiopharmaceutical for cancer bone pain palliation", "Optical lasers and infrared-absorbing glass"],
        "spectralHex": "#B0BEC5"
    },
    63: {
        "funFacts": [
            "Europium is the most chemically reactive and softest of all the rare-earth elements.",
            "Europium phosphors give off brilliant red and blue fluorescence under ultraviolet light.",
            "Euro banknotes incorporate europium phosphors as an anti-counterfeiting security feature that glows under UV inspection."
        ],
        "everydayUses": ["Anti-counterfeiting fluorescent dye in Euro banknotes", "Red phosphor in LED screens and compact fluorescent bulbs", "Quantum memory research in quantum computing"],
        "spectralHex": "#E53935"
    },
    64: {
        "funFacts": [
            "Gadolinium has the highest thermal neutron capture cross-section of any known natural element.",
            "It is ferromagnetic at cool room temperatures below 20°C (68°F) and paramagnetic above that.",
            "Gadolinium complexes are injected intravenously as contrast agents in magnetic resonance imaging (MRI) scans."
        ],
        "everydayUses": ["Intravenous MRI contrast enhancement agents", "Neutron poison control rods in nuclear reactors", "Magnetocaloric magnetic refrigeration technology"],
        "spectralHex": "#B0BEC5"
    },
    65: {
        "funFacts": [
            "Terbium produces an intense, pure green fluorescence when excited by ultraviolet radiation.",
            "Terfenol-D, an alloy of terbium, dysprosium, and iron, expands and contracts in magnetic fields (magnetostriction) to turn any flat surface into a speaker.",
            "Named after the Swedish village of Ytterby."
        ],
        "everydayUses": ["Green phosphors in flat-panel displays and fluorescent lighting", "Terfenol-D magnetostrictive sonar transducers and naval acoustics", "Solid-state electronic memory devices"],
        "spectralHex": "#00E676"
    },
    66: {
        "funFacts": [
            "Dysprosium comes from the Greek 'dysprositos', meaning 'hard to get at', due to the difficulty of separating it from holmium.",
            "Adding dysprosium to neodymium magnets raises their resistance to demagnetization at the blistering operating temperatures of EV motors.",
            "It has one of the highest magnetic strengths (magnetic susceptibility) of any element."
        ],
        "everydayUses": ["Thermal stabilizer additive for EV neodymium electric traction motor magnets", "Nuclear reactor control rod neutron absorbers", "Laser host materials and halide lighting"],
        "spectralHex": "#B0BEC5"
    },
    67: {
        "funFacts": [
            "Holmium was named after Holmia, the Latin name for Stockholm, Sweden.",
            "It boasts the highest magnetic moment of any naturally occurring element, concentrating magnetic flux lines dramatically.",
            "Holmium:YAG surgical lasers emit mid-infrared light at 2.1 micrometers that precisely vaporizes kidney stones with minimal bleeding."
        ],
        "everydayUses": ["Holmium-YAG medical lasers for breaking up kidney stones and prostate surgery", "Magnetic pole pieces for generating ultra-high magnetic fields", "Yellow and red glass coloration"],
        "spectralHex": "#B0BEC5"
    },
    68: {
        "funFacts": [
            "Erbium's distinctive pink salts were discovered in 1843 in Ytterby minerals.",
            "Erbium-doped fiber amplifiers (EDFAs) amplify optical signals directly without converting them to electricity, powering transoceanic internet fiber cables.",
            "Erbium lasers at 2,940 nm target water in skin tissue, making them standard for cosmetic laser skin resurfacing."
        ],
        "everydayUses": ["Erbium-doped fiber amplifiers (EDFA) powering global undersea internet cables", "Dermatological cosmetic skin resurfacing lasers", "Pink coloration in glass jewelry and sunglasses"],
        "spectralHex": "#F06292"
    },
    69: {
        "funFacts": [
            "Thulium is the second rarest naturally occurring rare-earth element after promethium.",
            "Named after Thule, the mythical ancient Greco-Roman name for the northernmost region of the known world.",
            "Portable X-ray machines use thulium-170, which generates penetrating radiation without requiring bulky electrical power supplies."
        ],
        "everydayUses": ["Portable battlefield medical and dental X-ray devices", "High-efficiency thulium fiber lasers for surgical cutting", "Blue phosphors in anti-counterfeiting Euro banknotes"],
        "spectralHex": "#B0BEC5"
    },
    70: {
        "funFacts": [
            "Ytterbium is the fourth element named after the Swedish mining village of Ytterby.",
            "Ytterbium optical lattice atomic clocks hold world records for tick stability, precise to one second in 30 billion years.",
            "Its electrical resistance increases by an order of magnitude under immense pressure, making it a natural underground stress sensor."
        ],
        "everydayUses": ["Next-generation optical lattice atomic clocks", "High-power industrial fiber lasers for welding and metal cutting", "Underground seismic stress sensors for earthquake monitoring"],
        "spectralHex": "#B0BEC5"
    },
    71: {
        "funFacts": [
            "Lutetium is the last, heaviest, and hardest of the lanthanide series.",
            "Named after Lutetia, the ancient Roman forerunner city of modern Paris.",
            "Lutetium oxyorthosilicate (LSO) scintillators are the premier detector crystals in medical Positron Emission Tomography (PET) scanners."
        ],
        "everydayUses": ["Scintillation crystals in medical PET cancer imaging scanners", "Petroleum catalytic cracking catalysts", "Targeted cancer radioligand therapy (Lutetium-177)"],
        "spectralHex": "#B0BEC5"
    },
    72: {
        "funFacts": [
            "Hafnium was discovered in Copenhagen in 1923 and named after the city's Latin name, Hafnia.",
            "It is so chemically identical to zirconium that isolating pure hafnium is one of the most notoriously difficult feats in inorganic chemistry.",
            "Modern microprocessors use hafnium oxide (high-k dielectrics) to prevent electrical current from leaking through sub-nanometer transistor gates."
        ],
        "everydayUses": ["Hafnium oxide high-k gate dielectrics in advanced computer microchips", "Nuclear submarine reactor control rods", "Plasma cutting torch electrode tips"],
        "spectralHex": "#90A4AE"
    },
    73: {
        "funFacts": [
            "Named after King Tantalus of Greek mythology because of its 'tantalizing' inability to absorb acid when submerged in it.",
            "Tantalum is almost completely immune to chemical attack below 150°C, even by royal aqua regia.",
            "Tantalum capacitors pack enormous electrical capacitance into tiny volumes, essential for compact mobile electronics."
        ],
        "everydayUses": ["Micro-capacitors in smartphones, laptops, and automotive electronics", "Surgical bone screws, cranial plates, and prosthetic joints", "Corrosion-proof chemical processing heat exchangers"],
        "spectralHex": "#78909C"
    },
    74: {
        "funFacts": [
            "Tungsten has the highest melting point of all metallic elements (3,422°C / 6,192°F) and the highest tensile strength.",
            "Its chemical symbol 'W' comes from its German name 'Wolfram', meaning wolf-froth.",
            "Tungsten carbide (WC) is roughly twice as stiff as steel and is diamond-hard, making it the industry benchmark for metal cutting tools."
        ],
        "everydayUses": ["Incandescent light bulb filaments and TIG welding electrodes", "Tungsten carbide drill bits, end mills, and mining tools", "Kinetic energy armor-piercing anti-tank penetrators"],
        "spectralHex": "#CFD8DC"
    },
    75: {
        "funFacts": [
            "Rhenium was the last stable, non-radioactive element discovered in nature (isolated in Germany in 1925).",
            "Named after the river Rhine ('Rhenus' in Latin).",
            "It has the third highest melting point of any element, and adding rhenium prevents nickel superalloys from deforming (creeping) in jet engines."
        ],
        "everydayUses": ["Nickel-based superalloy turbine blades in commercial jet engines", "Lead-free high-octane gasoline reformate catalysts", "High-temperature thermocouples"],
        "spectralHex": "#90A4AE"
    },
    76: {
        "funFacts": [
            "Osmium is the densest naturally occurring element on Earth: a soccer-ball-sized sphere weighs about 60 kg (132 lbs).",
            "Named from the Greek 'osme' (odor) because osmium tetroxide vapor has a sharp, pungent, suffocating smell.",
            "It is twice as dense as lead and remains shiny and unreactive under atmospheric conditions."
        ],
        "everydayUses": ["Wear-resistant fountain pen nib tips and phonograph needles", "Biological tissue staining in transmission electron microscopy (TEM)", "Extreme-wear electrical instrument pivots"],
        "spectralHex": "#90A4AE"
    },
    77: {
        "funFacts": [
            "Iridium is the most corrosion-resistant metal known, defying attack by acids, molten metals, and atmospheric air even at 2,000°C.",
            "A thin worldwide layer of iridium-rich clay in the geological strata marks the KT boundary when a giant asteroid wiped out the dinosaurs 66 million years ago.",
            "Named after Iris, the Greek goddess of the rainbow, due to the striking multi-colored salts it forms."
        ],
        "everydayUses": ["Spark plug electrodes for aircraft and high-performance racing cars", "Crucibles for growing high-purity single crystal laser rods", "Deep-sea telecommunication cable repeating amplifiers"],
        "spectralHex": "#ECEFF1"
    },
    78: {
        "funFacts": [
            "Platinum is so unreactive that all the platinum ever mined in human history could easily fit inside an average living room.",
            "The standard kilogram weight (Le Grand K) was cast from an alloy of 90% platinum and 10% iridium.",
            "Cisplatin, a coordination complex of platinum, is one of the most effective and widely used chemotherapy cancer medications in history."
        ],
        "everydayUses": ["Automotive exhaust catalytic converters", "Cisplatin and carboplatin life-saving chemotherapy drugs", "Precious jewelry and hydrogen fuel cell proton-exchange catalysts"],
        "spectralHex": "#E0E0E0"
    },
    79: {
        "funFacts": [
            "Gold is the most malleable metal known: a single ounce can be beaten into a continuous sheet spanning over 9 square meters.",
            "Gold does not rust, tarnish, or corrode, retaining its dazzling luster for thousands of years in tombs and sunken shipwrecks.",
            "Visors of astronaut space helmets are coated in a sub-micron film of pure gold that reflects searing solar infrared radiation."
        ],
        "everydayUses": ["Fine jewelry, monetary reserve bullion, and coinage", "Corrosion-free microchip bond wires and electronic connectors", "Infrared-reflective gold coatings on astronaut visors and satellite thermal blankets"],
        "spectralHex": "#FFD700"
    },
    80: {
        "funFacts": [
            "Mercury is the only metallic element that is liquid at standard room temperature and pressure.",
            "Historically nicknamed 'quicksilver', it is so dense (13.5 g/cm³) that iron anvil blocks and bowling balls float effortlessly on its surface.",
            "Elemental mercury vapors and organic mercury compounds (like methylmercury) are potent neurotoxins."
        ],
        "everydayUses": ["Fluorescent lighting gas discharge tubes", "Dental amalgam tooth fillings (alloyed with silver and tin)", "Traditional mercury barometers and clinical thermometers"],
        "spectralHex": "#40C4FF"
    },
    81: {
        "funFacts": [
            "Thallium was discovered in 1861 by Sir William Crookes via its bright emerald green spectral line, earning its Greek name 'thallos' (green shoot).",
            "It was notoriously used in Agatha Christie murder mysteries as an untraceable poison dubbed 'The Poisoner's Poison'.",
            "Thallium salts cause severe hair loss (alopecia), gastrointestinal illness, and nerve paralysis."
        ],
        "everydayUses": ["Cardiac stress-test myocardial perfusion imaging (Thallium-201)", "Specialized low-melting infrared optical lenses", "High-density liquids for sink-float mineral separation"],
        "spectralHex": "#00E676"
    },
    82: {
        "funFacts": [
            "Lead is the final, stable endpoint of the radioactive decay chains of uranium and thorium.",
            "Ancient Romans lined their aqueducts, baths, and water pipes with lead, and sweetened their wine with lead acetate ('sugar of lead').",
            "Because of its dense atomic structure, lead is the universal shield against X-rays and gamma radiation."
        ],
        "everydayUses": ["Lead-acid automotive starter batteries", "Medical X-ray protective aprons and radiation shielding walls", "Ammunition bullets and scuba diving counterweights"],
        "spectralHex": "#78909C"
    },
    83: {
        "funFacts": [
            "Bismuth crystals form mesmerizing, stepped hopper structures that shimmer with psychedelic rainbow colors due to an iridescent oxide film.",
            "Although technically radioactive, bismuth-209 has a half-life of 20 quintillion years—over a billion times the age of the entire universe!",
            "Unlike its heavy metal neighbors lead and thallium, bismuth is remarkably non-toxic to humans."
        ],
        "everydayUses": ["Pepto-Bismol stomach soothing medication (bismuth subsalicylate)", "Non-toxic lead replacement in birdshot ammunition and plumbing solder", "Automatic fire sprinkler fusible safety plugs"],
        "spectralHex": "#FF80AB"
    },
    84: {
        "funFacts": [
            "Discovered in 1898 by Marie and Pierre Curie and named in honor of Marie's native homeland Poland.",
            "Polonium is over 250,000 times more toxic than hydrogen cyanide by weight due to intense alpha particle bombardment.",
            "A tiny capsule of polonium glows with a faint blue luminescence caused by ionizing surrounding air molecules."
        ],
        "everydayUses": ["Antistatic ionizer brushes for photographic film and precision cleanrooms", "Radioisotope thermoelectric generators (RTG) for Soviet Lunokhod lunar rovers", "Beryllium-polonium neutron initiators in early nuclear weapons"],
        "spectralHex": "#00E5FF"
    },
    85: {
        "funFacts": [
            "Astatine is the rarest naturally occurring element on Earth, with less than 30 grams existing in the entire planetary crust at any instant.",
            "Its name comes from the Greek 'astatos', which translates to 'unstable'.",
            "Targeted Alpha Therapy (TAT) uses astatine-211 to seek out cancer cells and destroy them with pinpoint alpha radiation."
        ],
        "everydayUses": ["Targeted alpha particle therapy for microscopic metastatic cancers", "Radiochemistry research into superheavy halogen chemistry", "Nuclear physics tracer research"],
        "spectralHex": "#B0BEC5"
    },
    86: {
        "funFacts": [
            "Radon is a dense, invisible radioactive noble gas produced by the natural decay of uranium in soils and granite rocks.",
            "It is the second leading cause of lung cancer in the world after cigarette smoking.",
            "When frozen below -71°C, solid radon glows with a brilliant, ghostly reddish-orange phosphorescence."
        ],
        "everydayUses": ["Radon gas basement testing and mitigation detectors", "Hydrological groundwater tracking and earthquake fault monitoring", "Historical radiation seed implants for prostate brachytherapy"],
        "spectralHex": "#FF5252"
    },
    87: {
        "funFacts": [
            "Francium is the second rarest element in the Earth's crust after astatine, with at most 20 to 30 grams present worldwide.",
            "Discovered in 1939 by Marguerite Perey at the Curie Institute in Paris, making it the last naturally occurring element discovered.",
            "Its longest-lived isotope, francium-223, has a fleeting half-life of only 22 minutes."
        ],
        "everydayUses": ["Laser-trapping experiments to probe weak nuclear forces and parity violation", "Quantum electrodynamics atomic spectroscopy testing", "Advanced nuclear physics research"],
        "spectralHex": "#FF1744"
    },
    88: {
        "funFacts": [
            "Discovered by Marie and Pierre Curie in 1898, radium glows with a faint pale-green luminosity in the dark.",
            "In the early 20th century, 'Radium Girls' painted glowing clock dials with radium paint, tragically ingesting fatal doses when pointing their brushes with their lips.",
            "One gram of radium-226 produces roughly 1 curie of radioactivity—the historical definition of the unit."
        ],
        "everydayUses": ["Radium-223 (Xofigo) targeted therapy for bone metastases in prostate cancer", "Historical luminous wristwatches and aircraft cockpit instrument dials", "Early industrial radiography inspection"],
        "spectralHex": "#76FF03"
    },
    89: {
        "funFacts": [
            "Actinium gives its name to the actinide series of 15 radioactive heavy elements.",
            "Named after the Greek 'aktis' (ray or beam) because of its intense radioactivity; it glows in the dark with an eerie pale blue light.",
            "Actinium-225 is currently one of the most promising isotopes in targeted alpha-emitter cancer therapy."
        ],
        "everydayUses": ["Actinium-225 targeted alpha therapy (TAT) clinical cancer treatments", "Neutron sources when combined with beryllium", "Thermodynamic research into actinide chemistry"],
        "spectralHex": "#80D8FF"
    },
    90: {
        "funFacts": [
            "Thorium was named after Thor, the Norse god of thunder and lightning.",
            "Thorium is roughly three to four times more abundant in Earth's crust than uranium and could power safe molten-salt nuclear reactors.",
            "Thorium dioxide has the highest melting point of all known oxides (3,390°C / 6,134°F)."
        ],
        "everydayUses": ["Fuel in advanced thorium molten salt nuclear power reactors (LFTR)", "Incandescent camping lantern mantles (thorium oxide)", "High-temperature heat-resistant welding electrodes"],
        "spectralHex": "#ECEFF1"
    },
    91: {
        "funFacts": [
            "Named 'protactinium' meaning 'parent of actinium' because it decays into actinium through alpha decay.",
            "It is one of the rarest, most toxic, and most expensive naturally occurring elements.",
            "It is naturally present in trace amounts in pitchblende uranium ores."
        ],
        "everydayUses": ["Uranium-thorium radiometric dating of marine sediments and corals", "Basic scientific nuclear research into actinide valence chemistry", "Specialized nuclear physics detectors"],
        "spectralHex": "#B0BEC5"
    },
    92: {
        "funFacts": [
            "Uranium is the heaviest naturally occurring element found in substantial quantities on Earth.",
            "The fission of a single uranium pellet the size of a fingertip produces the same energy as one ton of coal or three barrels of oil.",
            "Depleted uranium is so dense (19.1 g/cm³) that it is used for tank armor plating and civilian aircraft balance weights."
        ],
        "everydayUses": ["Nuclear power generation in commercial civilian reactors", "Military armor-piercing kinetic rounds and tank protective armor", "Depleted uranium ballast counterweights in commercial Boeing 747 aircraft"],
        "spectralHex": "#76FF03"
    },
    93: {
        "funFacts": [
            "Neptunium was the very first synthetic transuranic element ever created, synthesized in 1940 at UC Berkeley.",
            "Named after Neptune, the planet just beyond Uranus in the solar system.",
            "Neptunium-237 is a precursor isotope used to synthesize pure plutonium-238 for deep-space NASA batteries."
        ],
        "everydayUses": ["Precursor material for manufacturing plutonium-238 space battery fuel", "High-energy neutron detection instruments", "Transuranic nuclear physics research"],
        "spectralHex": "#80CBC4"
    },
    94: {
        "funFacts": [
            "Plutonium-238 generates so much decay heat that a golf-ball-sized sphere glows cherry-red and stays hot to the touch for decades.",
            "Radioisotope thermoelectric generators (RTGs) fueled by plutonium-238 power NASA's Voyager 1 & 2 probes, New Horizons, and the Curiosity & Perseverance Mars rovers.",
            "Named after the dwarf planet Pluto by Glenn Seaborg and his team in 1940."
        ],
        "everydayUses": ["Radioisotope thermoelectric power sources (RTG) on Mars rovers and deep space probes", "Nuclear weapon fissile cores (plutonium-239)", "Mixed oxide (MOX) fuel for nuclear power reactors"],
        "spectralHex": "#D50000"
    },
    95: {
        "funFacts": [
            "Americium is found inside millions of homes worldwide: household smoke detectors contain a microscopic speck of americium-241.",
            "It was named in honor of the Americas, mirroring its rare-earth homologue europium named after Europe.",
            "The alpha particles emitted by americium ionize smoke particles, breaking an electrical circuit to sound the alarm."
        ],
        "everydayUses": ["Household ionization smoke detectors (Americium-241)", "Industrial non-destructive thickness gauging for metals and plastics", "Neutron moisture probes for highway construction and agriculture"],
        "spectralHex": "#B0BEC5"
    },
    96: {
        "funFacts": [
            "Named in honor of Marie and Pierre Curie, pioneers of radioactivity research.",
            "Curium glows with an intense, spooky purple-blue luminescence in the dark due to self-induced air ionization.",
            "Alpha Particle X-Ray Spectrometers (APXS) carrying curium-244 have landed on Mars to analyze the elemental composition of Martian rocks."
        ],
        "everydayUses": ["Alpha Particle X-ray Spectrometer (APXS) sensors on NASA Mars rovers", "Power source for specialized radioisotope thermoelectric generators", "Transuranic element synthesis feedstock"],
        "spectralHex": "#7C4DFF"
    },
    97: {
        "funFacts": [
            "Berkelium was discovered in 1949 and named after the city of Berkeley, California, and the University of California, Berkeley.",
            "Only about one gram of berkelium has ever been produced worldwide since its discovery.",
            "Berkelium-249 served as the crucial bombarding target material used to discover tennessine (element 117) in 2009."
        ],
        "everydayUses": ["Target material for synthesizing superheavy elements like Tennessine", "Fundamental nuclear actinide research", "Heavy element chemical bond investigations"],
        "spectralHex": "#B0BEC5"
    },
    98: {
        "funFacts": [
            "Named after the state of California and the University of California.",
            "Californium-252 is an astonishingly potent neutron emitter: a single microgram emits 2.3 million neutrons every second.",
            "It is used to scan passenger luggage for hidden explosives and detect microscopic stress fractures in airplane wings."
        ],
        "everydayUses": ["Neutron moisture and density gauges for oil wells", "Neutron radiography for airplane wing structural crack detection", "Starting up commercial nuclear reactors and luggage explosives detectors"],
        "spectralHex": "#B0BEC5"
    },
    99: {
        "funFacts": [
            "Einsteinium was unexpectedly discovered in the radioactive debris fallout of the 'Ivy Mike' thermonuclear explosion in 1952.",
            "Named in honor of Albert Einstein, who died shortly after its public announcement.",
            "Einsteinium glows with a bright, visible bluish light due to the tremendous self-radiation that destroys its crystal lattice within hours."
        ],
        "everydayUses": ["Target material for the synthesis of mendelevium (element 101)", "Fundamental research into relativistic electron behavior in heavy actinides", "Decay chain spectroscopy"],
        "spectralHex": "#40C4FF"
    },
    100: {
        "funFacts": [
            "Fermium was also discovered in the debris of the first hydrogen bomb test ('Ivy Mike') and named after Enrico Fermi.",
            "Fermium-257 is the heaviest atom that can ever be formed by neutron capture in a nuclear reactor.",
            "No macroscopic quantity of fermium has ever been seen by the human eye."
        ],
        "everydayUses": ["Nuclear physics decay mode research", "Studying spontaneous nuclear fission thresholds", "Spectroscopic mapping of heavy elements"],
        "spectralHex": "#B0BEC5"
    },
    101: {
        "funFacts": [
            "Named in honor of Dmitri Mendeleev, the Russian chemist who created the periodic table of elements.",
            "Synthesized atom-by-atom in 1955: the original synthesis yielded only 17 individual atoms.",
            "It was the first element discovered where atoms were identified and counted one by one."
        ],
        "everydayUses": ["Probing actinide-lanthanide chemical parallels", "Atom-at-a-time radioactive tracking experiments", "Single-atom chemical property determinations"],
        "spectralHex": "#B0BEC5"
    },
    102: {
        "funFacts": [
            "Named in honor of Alfred Nobel, inventor of dynamite and benefactor of the Nobel Prizes.",
            "Nobelium is anomalous because its +2 oxidation state is remarkably stable in aqueous solution, unlike other actinides.",
            "Its longest-lived isotope, nobelium-259, has a half-life of 58 minutes."
        ],
        "everydayUses": ["Investigation of relativistic chemical effects in transactinide elements", "Nuclear decay systematics studies", "Testing atomic orbital contraction theories"],
        "spectralHex": "#B0BEC5"
    },
    103: {
        "funFacts": [
            "Named after Ernest Lawrence, inventor of the cyclotron particle accelerator and founder of Berkeley Lab.",
            "Lawrencium is the final element of the actinide series and sits at the boundary of the d-block transition metals.",
            "Its 7p electron orbital is stabilized by relativistic speeds, making its valence behavior uniquely fascinating to theorists."
        ],
        "everydayUses": ["Investigating relativistic electron shifts in heavy atoms", "Single-atom chromatography experiments", "Validating quantum chemistry predictive models"],
        "spectralHex": "#B0BEC5"
    },
    104: {
        "funFacts": [
            "Named after Ernest Rutherford, the father of nuclear physics who discovered the atomic nucleus.",
            "Rutherfordium was the center of a bitter Cold War naming dispute between American and Soviet scientists (who wanted it named Kurchatovium).",
            "It is the first superheavy transactinide element on the periodic table."
        ],
        "everydayUses": ["Exploring transactinide group 4 chemical homologues", "Validating superheavy nuclear shell structure theories", "Gas-phase chemical reaction experiments with single atoms"],
        "spectralHex": "#B0BEC5"
    },
    105: {
        "funFacts": [
            "Named in honor of Dubna, Russia, the home of the Joint Institute for Nuclear Research (JINR).",
            "Synthesized by bombarding californium-249 with nitrogen ions.",
            "Dubnium forms pentahalide compounds similar to its lighter cousins niobium and tantalum."
        ],
        "everydayUses": ["Basic nuclear physics research into transactinide fission barriers", "Studying group 5 coordination chemistry of single atoms", "Testing liquid chromatography of unstable isotopes"],
        "spectralHex": "#B0BEC5"
    },
    106: {
        "funFacts": [
            "Named in honor of American nuclear chemist Glenn T. Seaborg while he was still alive, causing immense international controversy.",
            "Seaborg remarked that having an element named after him was a greater honor than winning the Nobel Prize.",
            "Seaborgium exhibits a +6 oxidation state, behaving chemically like tungsten and molybdenum."
        ],
        "everydayUses": ["Gas chromatography studies of volatile hexacarbonyl complexes", "Testing relativistic effects on valence electron shells", "Probing heavy-ion fusion reactions"],
        "spectralHex": "#B0BEC5"
    },
    107: {
        "funFacts": [
            "Named in honor of Niels Bohr, the Danish physicist who developed the foundational quantum model of the atom.",
            "Synthesized in 1981 at the GSI Helmholtz Centre for Heavy Ion Research in Darmstadt, Germany.",
            "Bohrium forms a volatile oxychloride compound (BhO₃Cl), confirming its position as a group 7 transition metal."
        ],
        "everydayUses": ["Single-molecule thermochromatography experiments", "Evaluating superheavy transition metal bond stability", "Exploring the limits of atomic stability"],
        "spectralHex": "#B0BEC5"
    },
    108: {
        "funFacts": [
            "Named after the German state of Hesse (Latin 'Hassia'), where the GSI discovery laboratory is located.",
            "Hassium forms a volatile tetroxide (HsO₄) that condenses onto cold gold detectors, proving it behaves like its lighter homologue osmium.",
            "Its longest-lived known isotope has a half-life of roughly 16 seconds."
        ],
        "everydayUses": ["Chemical gas-phase detection of volatile superheavy tetroxides", "Testing the periodic law in the 7th period", "Synthesizing heavier transactinides"],
        "spectralHex": "#B0BEC5"
    },
    109: {
        "funFacts": [
            "Named in honor of Austrian-Swedish physicist Lise Meitner, who co-discovered nuclear fission with Otto Hahn.",
            "Meitner is the only non-mythological woman honored exclusively with an element on the periodic table (curium honors both Marie and Pierre Curie).",
            "Created by bombarding bismuth-209 with iron-58 nuclei."
        ],
        "everydayUses": ["Studying nuclear shell closures near magic numbers", "Investigating fission barrier heights in heavy isotopes", "Validating quantum relativistic atomic simulations"],
        "spectralHex": "#B0BEC5"
    },
    110: {
        "funFacts": [
            "Named after the German city of Darmstadt, where the element was first synthesized in 1994 at GSI.",
            "Created by fusing a lead-208 target with a beam of nickel-62 ions in a particle accelerator.",
            "It is expected to be a dense, precious metal belonging to group 10 alongside platinum."
        ],
        "everydayUses": ["Fundamental studies in cold fusion nuclear synthesis", "Probing group 10 relativistic contraction phenomena", "Alpha decay chain spectroscopy"],
        "spectralHex": "#B0BEC5"
    },
    111: {
        "funFacts": [
            "Named in honor of Wilhelm Conrad Röntgen, the German physicist who discovered X-rays in 1895.",
            "As a group 11 element, it is predicted to be a dense, golden-colored metal and the heaviest 'coinage metal'.",
            "Relativistic effects pull its valence s-electrons so close to the nucleus that roentgenium behaves more like a noble metal than gold."
        ],
        "everydayUses": ["Nuclear research into relativistic effects on atomic radii", "High-energy heavy-ion beam collision experiments", "Investigating superheavy coinage metal properties"],
        "spectralHex": "#FFD700"
    },
    112: {
        "funFacts": [
            "Named in honor of Nicolaus Copernicus, the astronomer who formulated the heliocentric model of the solar system.",
            "Relativistic effects make copernicium so volatile that it is predicted to be a liquid or gas at room temperature, behaving like a noble gas.",
            "When individual copernicium atoms are deposited on gold, they bond weakly through van der Waals forces."
        ],
        "everydayUses": ["Gas chromatography adsorption studies on gold surfaces", "Investigating whether relativity turns metals into noble gases", "Extreme superheavy element synthesis"],
        "spectralHex": "#40C4FF"
    },
    113: {
        "funFacts": [
            "Nihonium was the very first element discovered in Asia, synthesized at RIKEN in Wako, Japan.",
            "Its name comes from 'Nihon', the Japanese name for Japan, meaning 'Land of the Rising Sun'.",
            "The Japanese discovery team worked for over nine years and bombarded bismuth with over 100 trillion zinc ions to confirm three atoms."
        ],
        "everydayUses": ["Exploring p-block spin-orbit splitting effects", "Synthesizing new neutron-rich superheavy isotopes", "Frontier particle accelerator experimentation"],
        "spectralHex": "#B0BEC5"
    },
    114: {
        "funFacts": [
            "Named after the Flerov Laboratory of Nuclear Reactions in Dubna, Russia, which was founded by physicist Georgy Flyorov.",
            "Flerovium sits right at the predicted shores of the 'Island of Stability', where superheavy nuclei were hypothesized to live for years.",
            "Experiments indicate flerovium is unusually volatile, behaving more like an inert gas than lead or tin."
        ],
        "everydayUses": ["Testing the 'Island of Stability' nuclear shell theory", "Surface thermochromatography of volatile superheavy elements", "Relativistic quantum chemistry verification"],
        "spectralHex": "#B0BEC5"
    },
    115: {
        "funFacts": [
            "Named in honor of the Moscow region (Oblast), where the Dubna Joint Institute for Nuclear Research is situated.",
            "Decays within milliseconds by emitting alpha particles into nihonium-284.",
            "Before its official synthesis, element 115 famously featured in UFO conspiracy theories popularized by Bob Lazar in 1989."
        ],
        "everydayUses": ["Pioneering decay chain pathways to new isotopes", "Heavy-ion collision dynamics research with calcium-48 beams", "Exploring superheavy nuclear structure"],
        "spectralHex": "#B0BEC5"
    },
    116: {
        "funFacts": [
            "Named in honor of the Lawrence Livermore National Laboratory (LLNL) in Livermore, California.",
            "Synthesized through a fruitful Russian-American collaboration by bombarding curium-248 targets with calcium-48 projectiles.",
            "Livermorium is a superheavy chalcogen belonging to group 16 beneath polonium."
        ],
        "everydayUses": ["Probing the decay modes of group 16 superheavy elements", "Nuclear cross-section calculations for actinide target collisions", "Advanced accelerator target chemistry"],
        "spectralHex": "#B0BEC5"
    },
    117: {
        "funFacts": [
            "Named after the state of Tennessee, recognizing the contributions of Oak Ridge National Laboratory and Vanderbilt University.",
            "It is the second-heaviest element currently known and the penultimate member of the halogen family.",
            "Synthesizing tennessine required 22 milligrams of precious berkelium-249 target produced over months in Oak Ridge's High Flux Isotope Reactor."
        ],
        "everydayUses": ["Investigating superheavy halogen-to-metal transitions", "Testing spin-orbit relativistic orbital destabilization", "Nuclear decay chain spectroscopy"],
        "spectralHex": "#B0BEC5"
    },
    118: {
        "funFacts": [
            "Oganesson is the heaviest element ever verified on the periodic table of elements with atomic number 118.",
            "Named in honor of Russian nuclear physicist Yuri Oganessian, the preeminent pioneer in the discovery of superheavy elements.",
            "Despite sitting in the noble gas column (group 18), relativistic calculations predict that oganesson is actually a solid semiconductor with a smeared-out electron cloud."
        ],
        "everydayUses": ["Completing the 7th row of the periodic table of elements", "Pushing the extreme boundaries of atomic physics and quantum electrodynamics", "Investigating electron cloud smearing and relativistic Thomas-Fermi effects"],
        "spectralHex": "#9C27B0"
    }
}

elements = []

for i in range(1, 119):
    name_key = order[i - 1]
    raw = lookup[name_key]
    
    num = raw.get("number", i)
    sym = raw.get("symbol")
    name = raw.get("name")
    cat = raw.get("category", "")
    group = raw.get("group")
    period = raw.get("period")
    block = raw.get("block")
    atomic_mass = raw.get("atomic_mass")
    electronegativity = raw.get("electronegativity_pauling")
    melt = raw.get("melt")
    boil = raw.get("boil")
    shells = raw.get("shells", [])
    electron_config = raw.get("electron_configuration", "")
    summary = raw.get("summary", "")
    discovered_by = raw.get("discovered_by")
    phase = raw.get("phase", "Solid")
    
    # Clean density in g/cm3
    density = raw.get("density_g_cm3")
    if density is None and raw.get("density") is not None:
        if raw.get("density_unit") == "g/L":
            density = round(raw.get("density") / 1000.0, 6)
        else:
            density = raw.get("density")
            
    details = ELEMENT_DETAILS.get(num, {})
    
    fun_facts = details.get("funFacts", [
        f"{name} is an element with atomic number {num}.",
        summary[:150] + "..." if summary else f"Discovered by {discovered_by or 'scientists'}."
    ])
    everyday_uses = details.get("everydayUses", [
        "Scientific research and spectroscopy",
        "Materials science and chemical synthesis",
        "Laboratory education and physics studies"
    ])
    spectral_hex = details.get("spectralHex", "#00E5FF")
    cpk_hex = ("#" + raw.get("cpk-hex")) if raw.get("cpk-hex") else "#CCCCCC"
    
    el_obj = {
        "number": num,
        "symbol": sym,
        "name": name,
        "category": cat,
        "group": group,
        "period": period,
        "block": block,
        "atomicMass": atomic_mass,
        "electronegativity": electronegativity,
        "density": density,
        "meltingPoint": melt,
        "boilingPoint": boil,
        "shells": shells,
        "electronConfiguration": electron_config,
        "funFacts": fun_facts,
        "everydayUses": everyday_uses,
        "spectralHex": spectral_hex,
        "cpkHex": cpk_hex,
        "summary": summary,
        "discoveredBy": discovered_by,
        "phase": phase
    }
    elements.append(el_obj)

print("Generated elements:", len(elements))
with open("src/data/elements.json", "w") as f:
    json.dump(elements, f, indent=2)
print("Saved to src/data/elements.json")
