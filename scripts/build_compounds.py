import json

compounds = [
    {
        "formula": "H2O",
        "name": "Water",
        "elements": {"H": 2, "O": 1},
        "reactionMessage": "A sharp POP as hydrogen combusts in oxygen, producing clean, life-giving water vapor!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "Water is the universal solvent of life and one of the only substances that expands when it freezes, allowing ice to float and insulate aquatic life."
    },
    {
        "formula": "CO2",
        "name": "Carbon Dioxide",
        "elements": {"C": 1, "O": 2},
        "reactionMessage": "Carbon oxidizes completely with a glowing red heat, releasing bubbling fizz and dense gas!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "Plants convert CO2 into sugars and oxygen via photosynthesis. In solid form at -78.5°C, it is known as Dry Ice and sublimes without melting."
    },
    {
        "formula": "CO",
        "name": "Carbon Monoxide",
        "elements": {"C": 1, "O": 1},
        "reactionMessage": "Incomplete combustion yields an insidious, colorless, and odorless gas with a blue flame flicker.",
        "rarity": "uncommon",
        "category": "Inorganic",
        "trivia": "Carbon monoxide binds to human hemoglobin over 200 times more tightly than oxygen, which is why it is nicknamed the 'silent killer'."
    },
    {
        "formula": "NaCl",
        "name": "Sodium Chloride (Table Salt)",
        "elements": {"Na": 1, "Cl": 1},
        "reactionMessage": "A violent, blinding yellow fireball as explosive sodium reacts with toxic chlorine gas, leaving behind delicious edible crystals!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "Two dangerous elements—a metal that explodes in water and a poisonous suffocating gas—combine into table salt, an essential nutrient for human life."
    },
    {
        "formula": "CH4",
        "name": "Methane",
        "elements": {"C": 1, "H": 4},
        "reactionMessage": "Carbon captures four hydrogen atoms, forming the clean-burning primary fuel of natural gas!",
        "rarity": "common",
        "category": "Organic",
        "trivia": "Methane is the simplest alkane and a potent greenhouse gas, trapping 28 times more atmospheric heat than carbon dioxide over a century."
    },
    {
        "formula": "NH3",
        "name": "Ammonia",
        "elements": {"N": 1, "H": 3},
        "reactionMessage": "Under high simulated pressure and heat, nitrogen breaks its stubborn triple bond to latch onto three hydrogens!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "The Haber-Bosch process synthesizing ammonia from atmospheric nitrogen feeds nearly half of the global human population today through fertilizers."
    },
    {
        "formula": "Fe2O3",
        "name": "Iron(III) Oxide (Rust)",
        "elements": {"Fe": 2, "O": 3},
        "reactionMessage": "Slow oxidation creeps over the iron lattice, crumbling it into flaky reddish-brown rust!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "Iron oxide gives the surface of planet Mars its distinctive reddish-orange hue, as well as terracotta pottery and red ochre cave paintings."
    },
    {
        "formula": "H2O2",
        "name": "Hydrogen Peroxide",
        "elements": {"H": 2, "O": 2},
        "reactionMessage": "An extra oxygen atom is forced onto the water backbone, creating a fizzing, bubbling, bleaching oxidizer!",
        "rarity": "uncommon",
        "category": "Inorganic",
        "trivia": "Hydrogen peroxide readily decomposes into water and oxygen gas. Bombardier beetles shoot boiling hydrogen peroxide spray to deter predators!"
    },
    {
        "formula": "O2",
        "name": "Molecular Oxygen",
        "elements": {"O": 2},
        "reactionMessage": "Two oxygen atoms snap into a covalent double bond, creating the very breath of aerobic life!",
        "rarity": "common",
        "category": "Allotrope",
        "trivia": "Liquid oxygen is pale sky-blue and magnetic enough that it can be suspended between the poles of a powerful permanent magnet."
    },
    {
        "formula": "O3",
        "name": "Ozone",
        "elements": {"O": 3},
        "reactionMessage": "A flash of high-voltage lightning binds three oxygen atoms into a pungent, sharp-smelling shield!",
        "rarity": "rare",
        "category": "Allotrope",
        "trivia": "The ozone layer in the stratosphere absorbs 97-99% of the Sun's medium-frequency ultraviolet light, shielding life on Earth from severe DNA damage."
    },
    {
        "formula": "N2",
        "name": "Dinitrogen",
        "elements": {"N": 2},
        "reactionMessage": "Two nitrogen atoms lock into an unbreakable triple covalent bond, falling into peaceful chemical inertness.",
        "rarity": "common",
        "category": "Allotrope",
        "trivia": "Dinitrogen constitutes 78% of Earth's air. The bond energy of the N≡N triple bond is a staggering 945 kJ/mol, making it extraordinarily stable."
    },
    {
        "formula": "H2",
        "name": "Molecular Hydrogen",
        "elements": {"H": 2},
        "reactionMessage": "Two protons share a pair of electrons, forming the lightest, most ubiquitous molecule in the cosmos!",
        "rarity": "common",
        "category": "Allotrope",
        "trivia": "Hydrogen gas was used in early airships like the Zeppelin, but was replaced by non-flammable helium after the 1937 Hindenburg catastrophe."
    },
    {
        "formula": "HCl",
        "name": "Hydrochloric Acid (Hydrogen Chloride)",
        "elements": {"H": 1, "Cl": 1},
        "reactionMessage": "A crack of light initiates an explosive chain reaction, yielding choking acidic fumes!",
        "rarity": "common",
        "category": "Acid/Base",
        "trivia": "Hydrochloric acid is the primary component of gastric acid in the human stomach, maintaining an acidic pH of 1.5 to 3.5 to digest food proteins."
    },
    {
        "formula": "H2SO4",
        "name": "Sulfuric Acid",
        "elements": {"H": 2, "S": 1, "O": 4},
        "reactionMessage": "Dense, viscous droplets form with intense heat release—the undisputed 'King of Chemicals' is born!",
        "rarity": "uncommon",
        "category": "Acid/Base",
        "trivia": "Sulfuric acid production is so vital to industrial chemical manufacturing that a nation's annual production was historically an index of its industrial strength."
    },
    {
        "formula": "HNO3",
        "name": "Nitric Acid",
        "elements": {"H": 1, "N": 1, "O": 3},
        "reactionMessage": "Fuming yellow-red vapors billow as a potent oxidizer materializes, hungry to dissolve silver and copper!",
        "rarity": "uncommon",
        "category": "Acid/Base",
        "trivia": "When mixed with hydrochloric acid in a 1:3 ratio, it forms 'Aqua Regia' (royal water), which can dissolve noble metals like gold and platinum."
    },
    {
        "formula": "NaHCO3",
        "name": "Sodium Bicarbonate (Baking Soda)",
        "elements": {"Na": 1, "H": 1, "C": 1, "O": 3},
        "reactionMessage": "White, crystalline leavening power forms, ready to react with acids into fizzing CO2 bubbles!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "Baking soda releases carbon dioxide when heated or mixed with acids like lemon juice or buttermilk, causing cakes and cookies to rise."
    },
    {
        "formula": "CaCO3",
        "name": "Calcium Carbonate (Limestone / Chalk)",
        "elements": {"Ca": 1, "C": 1, "O": 3},
        "reactionMessage": "A milky precipitate settles out of solution, the fundamental building block of coral reefs and chalk cliffs!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "The White Cliffs of Dover and the ancient limestone blocks of the Great Pyramid of Giza are both made almost entirely of calcium carbonate."
    },
    {
        "formula": "SiO2",
        "name": "Silicon Dioxide (Quartz / Glass)",
        "elements": {"Si": 1, "O": 2},
        "reactionMessage": "Silicon and oxygen interlock into an ultra-tough tetrahedral crystal framework—pure rock crystal quartz!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "SiO2 makes up most beach sand. When melted at over 1,700°C and cooled quickly, it forms amorphous silica glass."
    },
    {
        "formula": "C6H12O6",
        "name": "Glucose",
        "elements": {"C": 6, "H": 12, "O": 6},
        "reactionMessage": "Sunlight and chlorophyll synthesized! A ring of six carbons crowned with sweet energy for cellular respiration!",
        "rarity": "uncommon",
        "category": "Organic",
        "trivia": "Glucose is the primary fuel used by the human brain and central nervous system, consuming about 120 grams of glucose every single day."
    },
    {
        "formula": "C2H6O",
        "name": "Ethanol",
        "elements": {"C": 2, "H": 6, "O": 1},
        "reactionMessage": "Sugars ferment into a clear, volatile liquid with a characteristic sweet aroma and intoxicating bite!",
        "rarity": "common",
        "category": "Organic",
        "trivia": "Ethanol is the alcohol found in beer and wine, and is also blended into gasoline (E10 and E85) as a renewable biofuel."
    },
    {
        "formula": "C2H4O2",
        "name": "Acetic Acid (Vinegar)",
        "elements": {"C": 2, "H": 4, "O": 2},
        "reactionMessage": "Ethanol oxidizes with a sharp, tangy aroma that makes your tastebuds tingle!",
        "rarity": "common",
        "category": "Acid/Base",
        "trivia": "Vinegar is a 4-8% aqueous solution of acetic acid. Glacial acetic acid freezes at 16.6°C (62°F) into ice-like crystals at room temperature."
    },
    {
        "formula": "N2O",
        "name": "Nitrous Oxide (Laughing Gas)",
        "elements": {"N": 2, "O": 1},
        "reactionMessage": "A sweet-smelling, slightly euphoric gas drifts from the reaction flask, inducing giggles and numbness!",
        "rarity": "uncommon",
        "category": "Inorganic",
        "trivia": "Used by dentists as a mild conscious sedative, and in drag racing and rocket engines as a high-density oxidizer for explosive acceleration."
    },
    {
        "formula": "SO2",
        "name": "Sulfur Dioxide",
        "elements": {"S": 1, "O": 2},
        "reactionMessage": "A suffocating, sharp smell of burnt matches fills the air with a choking bluish haze!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "Volcanoes spew millions of tons of sulfur dioxide during eruptions. In winemaking, SO2 is added to inhibit wild bacteria and oxidation."
    },
    {
        "formula": "H2S",
        "name": "Hydrogen Sulfide",
        "elements": {"H": 2, "S": 1},
        "reactionMessage": "PHEW! An overpowering stench of rotten eggs billows instantly from the beaker!",
        "rarity": "uncommon",
        "category": "Inorganic",
        "trivia": "Hydrogen sulfide paralyzes the olfactory nerve after a few breaths, making high lethal concentrations deceptively odorless to unsuspecting victims."
    },
    {
        "formula": "CaO",
        "name": "Calcium Oxide (Quicklime)",
        "elements": {"Ca": 1, "O": 1},
        "reactionMessage": "Heating limestone drives off carbon dioxide, leaving behind intensely reactive white quicklime!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "When heated in an oxy-hydrogen flame, quicklime glows with an intense white illumination, which gave theatrical fame to the phrase 'in the limelight'."
    },
    {
        "formula": "Ca(OH)2",
        "name": "Calcium Hydroxide (Slaked Lime)",
        "elements": {"Ca": 1, "O": 2, "H": 2},
        "reactionMessage": "Adding water to quicklime causes a violently boiling, hissing, steaming slaking reaction!",
        "rarity": "common",
        "category": "Acid/Base",
        "trivia": "Slaked lime is used to make traditional lime mortar, in corn nixtamalization to make corn tortillas, and to sweeten acidic garden soils."
    },
    {
        "formula": "C12H22O11",
        "name": "Sucrose (Table Sugar)",
        "elements": {"C": 12, "H": 22, "O": 11},
        "reactionMessage": "Glucose and fructose bond together into sparkling, sweet crystalline table sugar!",
        "rarity": "uncommon",
        "category": "Organic",
        "trivia": "Extracted primarily from sugarcane and sugar beets. When sucrose crystals are crushed in the dark with pliers, they emit flashes of blue light (triboluminescence)."
    },
    {
        "formula": "C9H8O4",
        "name": "Aspirin (Acetylsalicylic Acid)",
        "elements": {"C": 9, "H": 8, "O": 4},
        "reactionMessage": "Salicylic acid is acetylated, producing the world's most enduring pain reliever and fever reducer!",
        "rarity": "rare",
        "category": "Organic",
        "trivia": "Willow bark tea was used by Hippocrates in 400 BC for childbirth pain. Bayer chemist Felix Hoffmann synthesized pure aspirin in 1897."
    },
    {
        "formula": "C8H10N4O2",
        "name": "Caffeine",
        "elements": {"C": 8, "H": 10, "N": 4, "O": 2},
        "reactionMessage": "A surge of mental alertness! Four nitrogens and eight carbons fuse into the world's favorite psychoactive stimulant!",
        "rarity": "rare",
        "category": "Organic",
        "trivia": "Caffeine works by blocking adenosine receptors in your brain, preventing the chemical that signals tiredness from doing its job."
    },
    {
        "formula": "KOH",
        "name": "Potassium Hydroxide (Caustic Potash)",
        "elements": {"K": 1, "O": 1, "H": 1},
        "reactionMessage": "Potassium metal reacts violently with moisture, yielding a strongly alkaline, slippery caustic lye!",
        "rarity": "common",
        "category": "Acid/Base",
        "trivia": "Potassium hydroxide is used to make soft, liquid soaps and serves as the conductive alkaline electrolyte inside AA and AAA alkaline batteries."
    },
    {
        "formula": "NaOH",
        "name": "Sodium Hydroxide (Lye / Caustic Soda)",
        "elements": {"Na": 1, "O": 1, "H": 1},
        "reactionMessage": "White, hygroscopic pellets dissolve into water with intense exothermic heat!",
        "rarity": "common",
        "category": "Acid/Base",
        "trivia": "Lye saponifies fats into bar soap, dissolves stubborn hair clogs in drain cleaners, and gives Bavarian pretzels their glossy brown crust."
    },
    {
        "formula": "KCl",
        "name": "Potassium Chloride",
        "elements": {"K": 1, "Cl": 1},
        "reactionMessage": "Lilac sparks fly as potassium and chlorine neutralize each other into clean mineral salts!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "Used as a sodium-free table salt substitute for hypertensive patients, as crop fertilizer, and in lethal injection protocols."
    },
    {
        "formula": "MgO",
        "name": "Magnesium Oxide (Magnesia)",
        "elements": {"Mg": 1, "O": 1},
        "reactionMessage": "A blinding flash of white magnesium fire oxidizes into snowy white, heat-defying magnesia ash!",
        "rarity": "common",
        "category": "Inorganic",
        "trivia": "With an astonishing melting point of 2,852°C, MgO lines industrial steel furnaces and is used as gymnasts' grip chalk."
    },
    {
        "formula": "CuSO4",
        "name": "Copper(II) Sulfate",
        "elements": {"Cu": 1, "S": 1, "O": 4},
        "reactionMessage": "Brilliant azure-blue, diamond-like rhombic crystals precipitate from the evaporating solution!",
        "rarity": "uncommon",
        "category": "Inorganic",
        "trivia": "Anhydrous copper sulfate is grayish-white, but turns vibrant royal blue the instant it touches water, making it a classic chemical test for moisture."
    },
    {
        "formula": "TiO2",
        "name": "Titanium Dioxide",
        "elements": {"Ti": 1, "O": 2},
        "reactionMessage": "A brilliant white pigment precipitates with unmatched opacity and light-scattering prowess!",
        "rarity": "uncommon",
        "category": "Inorganic",
        "trivia": "TiO2 is the primary white pigment on Earth, found in everything from house paint and doughnut frosting to mineral sunscreen that blocks UV rays."
    },
    {
        "formula": "AgCl",
        "name": "Silver Chloride",
        "elements": {"Ag": 1, "Cl": 1},
        "reactionMessage": "Curdy white silver chloride precipitates instantly upon contact, darkening to purple under sunlight!",
        "rarity": "rare",
        "category": "Inorganic",
        "trivia": "Silver chloride's light sensitivity was the core chemical mechanism behind traditional black-and-white film photography."
    },
    {
        "formula": "C60",
        "name": "Buckminsterfullerene (Buckyball)",
        "elements": {"C": 60},
        "reactionMessage": "Sixty carbon atoms arc into an electric soot, self-assembling into a geodesic soccer ball of atomic perfection!",
        "rarity": "epic",
        "category": "Supermaterial",
        "trivia": "Named after architect Buckminster Fuller for its resemblance to his geodesic domes. The 1996 Nobel Prize in Chemistry celebrated its discovery."
    },
    {
        "formula": "BaSO4",
        "name": "Barium Sulfate",
        "elements": {"Ba": 1, "S": 1, "O": 4},
        "reactionMessage": "A dense, heavy white precipitate forms that is so insoluble that not even strong stomach acids can dissolve it!",
        "rarity": "uncommon",
        "category": "Inorganic",
        "trivia": "Patients drink a chalky suspension of barium sulfate before X-rays or CT scans because barium blocks X-rays, illuminating the digestive tract."
    },
    {
        "formula": "C2F4",
        "name": "Tetrafluoroethylene (Teflon Monomer)",
        "elements": {"C": 2, "F": 4},
        "reactionMessage": "Fluorine saturates the ethylene molecule, forming the ultra-slippery monomer of non-stick cookware!",
        "rarity": "rare",
        "category": "Organic",
        "trivia": "When polymerized into PTFE (Teflon), it has the third-lowest coefficient of friction of any known solid and gecko feet cannot stick to it!"
    },
    {
        "formula": "CCl2F2",
        "name": "Dichlorodifluoromethane (Freon-12)",
        "elements": {"C": 1, "Cl": 2, "F": 2},
        "reactionMessage": "A chilled, non-flammable gas condenses under pressure, historically chilling refrigerators worldwide.",
        "rarity": "rare",
        "category": "Halocarbon",
        "trivia": "Invented by Thomas Midgley Jr. in 1928, CFCs revolutionized air conditioning but were banned worldwide under the Montreal Protocol after destroying the ozone layer."
    },
    {
        "formula": "CH4N2O",
        "name": "Urea",
        "elements": {"C": 1, "H": 4, "N": 2, "O": 1},
        "reactionMessage": "Friedrich Wöhler synthesizes the first organic molecule from inorganic precursors in 1828, crushing vitalism!",
        "rarity": "uncommon",
        "category": "Organic",
        "trivia": "Wöhler's synthesis of urea proved that organic biological chemistry is governed by the exact same physical laws as non-living mineral chemistry."
    },
    {
        "formula": "SiC",
        "name": "Silicon Carbide (Carborundum)",
        "elements": {"Si": 1, "C": 1},
        "reactionMessage": "Subjected to searing 2,500°C electric heat, silicon and carbon fuse into shimmering rainbow moissanite crystals!",
        "rarity": "epic",
        "category": "Supermaterial",
        "trivia": "With a hardness of 9.5 on the Mohs scale, silicon carbide is used as ceramic armor plates, brake discs for hypercars, and synthetic diamond jewelry."
    },
    {
        "formula": "WC",
        "name": "Tungsten Carbide",
        "elements": {"W": 1, "C": 1},
        "reactionMessage": "Extreme sintering locks heavy tungsten with carbon into an alloy twice as stiff and dense as steel!",
        "rarity": "epic",
        "category": "Supermaterial",
        "trivia": "Tungsten carbide tips all industrial metalworking endmills, mining boreheads, and the tiny rolling ball in ballpoint pens."
    },
    {
        "formula": "GaAs",
        "name": "Gallium Arsenide",
        "elements": {"Ga": 1, "As": 1},
        "reactionMessage": "A lustrous gray compound crystalizes, allowing electrons to zip through five times faster than inside silicon!",
        "rarity": "rare",
        "category": "Semiconductor",
        "trivia": "GaAs solar panels power NASA's Mars rovers and deep space probes because of their supreme radiation hardness and high light conversion efficiency."
    },
    {
        "formula": "Al2O3",
        "name": "Aluminum Oxide (Sapphire / Ruby / Corundum)",
        "elements": {"Al": 2, "O": 3},
        "reactionMessage": "Aluminum burns in oxygen with intense heat, leaving an adamantine corundum lattice that crystallizes into gems!",
        "rarity": "rare",
        "category": "Inorganic",
        "trivia": "Pure Al2O3 is clear sapphire. With a pinch of chromium impurity it becomes red ruby; with titanium and iron it becomes deep blue sapphire."
    },
    {
        "formula": "XeF4",
        "name": "Xenon Tetrafluoride",
        "elements": {"Xe": 1, "F": 4},
        "reactionMessage": "IMPOSSIBLE! An inert noble gas has been coerced into chemical bonding! Shimmering colorless crystals form at 400°C!",
        "rarity": "legendary",
        "category": "Exotic Noble Gas",
        "trivia": "Synthesized in 1962, XeF4 shattered the century-old dogma that noble gases were completely unable to form chemical bonds."
    },
    {
        "formula": "XeO3",
        "name": "Xenon Trioxide",
        "elements": {"Xe": 1, "O": 3},
        "reactionMessage": "DANGER! Hydrolysis yields dry xenon trioxide crystals—a terrifyingly sensitive contact explosive waiting to detonate!",
        "rarity": "legendary",
        "category": "Exotic Noble Gas",
        "trivia": "Xenon trioxide is an intensely powerful oxidizing agent and dangerously shock-sensitive explosive that detonates into harmless xenon gas and oxygen."
    },
    {
        "formula": "UF6",
        "name": "Uranium Hexafluoride",
        "elements": {"U": 1, "F": 6},
        "reactionMessage": "Dense white crystals sublime directly into a corrosive gas at 56°C, ready for isotopic uranium enrichment centrifuges!",
        "rarity": "legendary",
        "category": "Nuclear",
        "trivia": "UF6 is the chemical compound used in gas centrifuge cascades around the world to separate fissile uranium-235 from uranium-238."
    },
    {
        "formula": "CHCl3",
        "name": "Chloroform (Trichloromethane)",
        "elements": {"C": 1, "H": 1, "Cl": 3},
        "reactionMessage": "Chlorinating methane yields a sweet-smelling, heavy, volatile liquid with famed vintage anesthetic power.",
        "rarity": "uncommon",
        "category": "Organic",
        "trivia": "Queen Victoria famously received chloroform anesthesia administered by Dr. John Snow during the birth of Prince Leopold in 1853."
    },
    {
        "formula": "C2H2",
        "name": "Acetylene (Ethyne)",
        "elements": {"C": 2, "H": 2},
        "reactionMessage": "Two carbons form an explosive triple bond, generating an oxy-acetylene flame searing hot at over 3,300°C!",
        "rarity": "uncommon",
        "category": "Organic",
        "trivia": "Oxy-acetylene welding torches produce the hottest chemical flame known, capable of slicing effortlessly through thick battleship steel."
    },
    {
        "formula": "C3H8",
        "name": "Propane",
        "elements": {"C": 3, "H": 8},
        "reactionMessage": "Pressurized into portable steel tanks, propane is ready to fuel backyard barbecue grills everywhere!",
        "rarity": "common",
        "category": "Organic",
        "trivia": "Propane is naturally odorless, so ethyl mercaptan (an intensely pungent sulfur compound) is added to make gas leaks immediately noticeable."
    },
    {
        "formula": "C8H18",
        "name": "Octane (Isooctane)",
        "elements": {"C": 8, "H": 18},
        "reactionMessage": "A branch-chained hydrocarbon synthesizes, ready to power high-compression internal combustion engines without knocking!",
        "rarity": "uncommon",
        "category": "Organic",
        "trivia": "2,2,4-trimethylpentane is defined as exactly 100 on the automotive 'octane rating' scale used at every gas station fuel pump."
    },
    {
        "formula": "C7H5N3O6",
        "name": "Trinitrotoluene (TNT)",
        "elements": {"C": 7, "H": 5, "N": 3, "O": 6},
        "reactionMessage": "Nitration of toluene yields yellow crystals that detonate with a shockwave velocity of 6,900 meters per second!",
        "rarity": "epic",
        "category": "Explosive/Energetic",
        "trivia": "TNT is so stable against impact and friction that it can be melted with steam and poured into artillery shells without exploding. Nuclear bomb yields are measured in kilotons of TNT."
    },
    {
        "formula": "C3H5N3O9",
        "name": "Nitroglycerin",
        "elements": {"C": 3, "H": 5, "N": 3, "O": 9},
        "reactionMessage": "SWEAT DROPS FORM... An oily, terrifyingly shock-sensitive contact liquid forms that detonates upon a slight bump!",
        "rarity": "epic",
        "category": "Explosive/Energetic",
        "trivia": "Alfred Nobel stabilized nitroglycerin by absorbing it into diatomaceous earth, inventing dynamite. It is also used sublingually to relieve angina heart pain."
    }
]

# Ensure requiredElements is present as alias
for c in compounds:
    c["requiredElements"] = dict(c["elements"])
    c["funReactionMessage"] = c["reactionMessage"]

print("Total compounds:", len(compounds))
with open("src/data/compounds.json", "w") as f:
    json.dump(compounds, f, indent=2)
print("Saved to src/data/compounds.json")
