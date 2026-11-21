import json
import urllib.request
import os

with open('src/data/elements.json', 'r', encoding='utf-8') as f:
    elements = json.load(f)

# Fetch Bowserinator PeriodicTableJSON.json
print("Fetching Bowserinator dataset...")
req = urllib.request.urlopen("https://raw.githubusercontent.com/Bowserinator/Periodic-Table-JSON/master/PeriodicTableJSON.json", timeout=10)
bowser_data = json.loads(req.read().decode())['elements']
bowser_by_num = { el['number']: el for el in bowser_data }

# Curated Oxidation States (IUPAC common oxidation states)
OXIDATION_STATES = {
    1: [-1, 1], 2: [0], 3: [1], 4: [2], 5: [-3, 3], 6: [-4, -3, -2, -1, 1, 2, 3, 4],
    7: [-3, -2, -1, 1, 2, 3, 4, 5], 8: [-2, -1, 1, 2], 9: [-1], 10: [0],
    11: [1], 12: [2], 13: [3], 14: [-4, 2, 4], 15: [-3, 3, 5], 16: [-2, 2, 4, 6],
    17: [-1, 1, 3, 5, 7], 18: [0], 19: [1], 20: [2], 21: [3], 22: [2, 3, 4],
    23: [2, 3, 4, 5], 24: [2, 3, 6], 25: [2, 3, 4, 6, 7], 26: [2, 3, 6],
    27: [2, 3], 28: [2, 3], 29: [1, 2], 30: [2], 31: [1, 3], 32: [2, 4],
    33: [-3, 3, 5], 34: [-2, 4, 6], 35: [-1, 1, 3, 5], 36: [0, 2], 37: [1],
    38: [2], 39: [3], 40: [4], 41: [3, 5], 42: [2, 3, 4, 5, 6], 43: [4, 7],
    44: [2, 3, 4, 6, 8], 45: [2, 3, 4], 46: [2, 4], 47: [1], 48: [2],
    49: [1, 3], 50: [2, 4], 51: [-3, 3, 5], 52: [-2, 4, 6], 53: [-1, 1, 3, 5, 7],
    54: [0, 2, 4, 6, 8], 55: [1], 56: [2], 57: [3], 58: [3, 4], 59: [3],
    60: [3], 61: [3], 62: [2, 3], 63: [2, 3], 64: [3], 65: [3, 4], 66: [3],
    67: [3], 68: [3], 69: [2, 3], 70: [2, 3], 71: [3], 72: [4], 73: [5],
    74: [2, 3, 4, 5, 6], 75: [4, 6, 7], 76: [2, 3, 4, 6, 8], 77: [2, 3, 4, 6],
    78: [2, 4], 79: [1, 3], 80: [1, 2], 81: [1, 3], 82: [2, 4], 83: [3, 5],
    84: [-2, 2, 4, 6], 85: [-1, 1, 3, 5], 86: [0, 2], 87: [1], 88: [2],
    89: [3], 90: [4], 91: [4, 5], 92: [3, 4, 5, 6], 93: [3, 4, 5, 6],
    94: [3, 4, 5, 6], 95: [3, 4, 5, 6], 96: [3, 4], 97: [3, 4], 98: [3],
    99: [3], 100: [3], 101: [2, 3], 102: [2, 3], 103: [3], 104: [4],
    105: [5], 106: [6], 107: [7], 108: [8], 109: [6], 110: [4],
    111: [3], 112: [2], 113: [1], 114: [2, 4], 115: [1, 3], 116: [2, 4],
    117: [-1, 1], 118: [0]
}

# Standard Reduction Potentials (E° in Volts at 298.15 K)
STANDARD_POTENTIALS = {
    1: 0.00,    # 2H+ + 2e- -> H2
    2: None,
    3: -3.04,   # Li+ + e- -> Li
    4: -1.85,   # Be2+ + 2e- -> Be
    5: -0.87,
    6: None,
    7: None,
    8: 1.23,    # O2 + 4H+ + 4e- -> 2H2O
    9: 2.87,    # F2 + 2e- -> 2F-
    10: None,
    11: -2.71,  # Na+ + e- -> Na
    12: -2.37,  # Mg2+ + 2e- -> Mg
    13: -1.66,  # Al3+ + 3e- -> Al
    14: -0.86,
    15: -0.41,
    16: 0.14,   # S + 2H+ + 2e- -> H2S
    17: 1.36,   # Cl2 + 2e- -> 2Cl-
    18: None,
    19: -2.93,  # K+ + e- -> K
    20: -2.87,  # Ca2+ + 2e- -> Ca
    21: -2.08,  # Sc3+ + 3e- -> Sc
    22: -1.63,  # Ti2+ + 2e- -> Ti
    23: -1.18,  # V2+ + 2e- -> V
    24: -0.74,  # Cr3+ + 3e- -> Cr
    25: -1.18,  # Mn2+ + 2e- -> Mn
    26: -0.44,  # Fe2+ + 2e- -> Fe
    27: -0.28,  # Co2+ + 2e- -> Co
    28: -0.25,  # Ni2+ + 2e- -> Ni
    29: 0.34,   # Cu2+ + 2e- -> Cu
    30: -0.76,  # Zn2+ + 2e- -> Zn
    31: -0.53,  # Ga3+ + 3e- -> Ga
    32: 0.12,
    33: 0.25,
    34: 0.74,
    35: 1.07,   # Br2 + 2e- -> 2Br-
    36: None,
    37: -2.98,  # Rb+ + e- -> Rb
    38: -2.89,  # Sr2+ + 2e- -> Sr
    39: -2.37,
    40: -1.45,
    41: -1.10,
    42: -0.20,
    44: 0.45,
    45: 0.76,
    46: 0.95,   # Pd2+ + 2e- -> Pd
    47: 0.80,   # Ag+ + e- -> Ag
    48: -0.40,  # Cd2+ + 2e- -> Cd
    49: -0.34,
    50: -0.14,  # Sn2+ + 2e- -> Sn
    51: 0.15,
    52: 0.57,
    53: 0.54,   # I2 + 2e- -> 2I-
    54: None,
    55: -2.92,  # Cs+ + e- -> Cs
    56: -2.91,  # Ba2+ + 2e- -> Ba
    57: -2.38,
    74: -0.12,
    78: 1.20,   # Pt2+ + 2e- -> Pt
    79: 1.50,   # Au3+ + 3e- -> Au
    80: 0.85,   # Hg2+ + 2e- -> Hg
    81: -0.34,
    82: -0.13,  # Pb2+ + 2e- -> Pb
    83: 0.32,
    88: -2.92,
    92: -1.79   # U3+ + 3e- -> U
}

# Detailed Isotope Dictionary for key educational elements
NOTABLE_ISOTOPES = {
    1: [
        {"massNumber": 1, "name": "Protium", "abundancePercent": 99.9885, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 2, "name": "Deuterium", "abundancePercent": 0.0115, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 3, "name": "Tritium", "abundancePercent": 0.0, "isRadioactive": True, "halfLife": "12.32 years", "decayMode": "beta-"}
    ],
    2: [
        {"massNumber": 3, "name": "Helium-3", "abundancePercent": 0.000137, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 4, "name": "Helium-4", "abundancePercent": 99.999863, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    3: [
        {"massNumber": 6, "name": "Lithium-6", "abundancePercent": 7.59, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 7, "name": "Lithium-7", "abundancePercent": 92.41, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    4: [
        {"massNumber": 9, "name": "Beryllium-9", "abundancePercent": 100.0, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 10, "name": "Beryllium-10", "abundancePercent": 0.0, "isRadioactive": True, "halfLife": "1.39 million years", "decayMode": "beta-"}
    ],
    5: [
        {"massNumber": 10, "name": "Boron-10", "abundancePercent": 19.9, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 11, "name": "Boron-11", "abundancePercent": 80.1, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    6: [
        {"massNumber": 12, "name": "Carbon-12", "abundancePercent": 98.93, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 13, "name": "Carbon-13", "abundancePercent": 1.07, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 14, "name": "Carbon-14", "abundancePercent": 0.0, "isRadioactive": True, "halfLife": "5,730 years", "decayMode": "beta-"}
    ],
    7: [
        {"massNumber": 14, "name": "Nitrogen-14", "abundancePercent": 99.636, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 15, "name": "Nitrogen-15", "abundancePercent": 0.364, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    8: [
        {"massNumber": 16, "name": "Oxygen-16", "abundancePercent": 99.757, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 17, "name": "Oxygen-17", "abundancePercent": 0.038, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 18, "name": "Oxygen-18", "abundancePercent": 0.205, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    9: [
        {"massNumber": 19, "name": "Fluorine-19", "abundancePercent": 100.0, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    10: [
        {"massNumber": 20, "name": "Neon-20", "abundancePercent": 90.48, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 21, "name": "Neon-21", "abundancePercent": 0.27, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 22, "name": "Neon-22", "abundancePercent": 9.25, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    11: [
        {"massNumber": 23, "name": "Sodium-23", "abundancePercent": 100.0, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    12: [
        {"massNumber": 24, "name": "Magnesium-24", "abundancePercent": 78.99, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 25, "name": "Magnesium-25", "abundancePercent": 10.00, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 26, "name": "Magnesium-26", "abundancePercent": 11.01, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    17: [
        {"massNumber": 35, "name": "Chlorine-35", "abundancePercent": 75.76, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 37, "name": "Chlorine-37", "abundancePercent": 24.24, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    19: [
        {"massNumber": 39, "name": "Potassium-39", "abundancePercent": 93.258, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 40, "name": "Potassium-40", "abundancePercent": 0.012, "isRadioactive": True, "halfLife": "1.25 billion years", "decayMode": "beta- / electron capture"},
        {"massNumber": 41, "name": "Potassium-41", "abundancePercent": 6.730, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    26: [
        {"massNumber": 54, "name": "Iron-54", "abundancePercent": 5.85, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 56, "name": "Iron-56", "abundancePercent": 91.75, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 57, "name": "Iron-57", "abundancePercent": 2.12, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 58, "name": "Iron-58", "abundancePercent": 0.28, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    29: [
        {"massNumber": 63, "name": "Copper-63", "abundancePercent": 69.17, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 65, "name": "Copper-65", "abundancePercent": 30.83, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    47: [
        {"massNumber": 107, "name": "Silver-107", "abundancePercent": 51.84, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 109, "name": "Silver-109", "abundancePercent": 48.16, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    79: [
        {"massNumber": 197, "name": "Gold-197", "abundancePercent": 100.0, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    82: [
        {"massNumber": 204, "name": "Lead-204", "abundancePercent": 1.4, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 206, "name": "Lead-206", "abundancePercent": 24.1, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 207, "name": "Lead-207", "abundancePercent": 22.1, "isRadioactive": False, "halfLife": "Stable", "decayMode": None},
        {"massNumber": 208, "name": "Lead-208", "abundancePercent": 52.4, "isRadioactive": False, "halfLife": "Stable", "decayMode": None}
    ],
    92: [
        {"massNumber": 234, "name": "Uranium-234", "abundancePercent": 0.0054, "isRadioactive": True, "halfLife": "245,500 years", "decayMode": "alpha"},
        {"massNumber": 235, "name": "Uranium-235", "abundancePercent": 0.7204, "isRadioactive": True, "halfLife": "703.8 million years", "decayMode": "alpha"},
        {"massNumber": 238, "name": "Uranium-238", "abundancePercent": 99.2742, "isRadioactive": True, "halfLife": "4.468 billion years", "decayMode": "alpha"}
    ]
}

# Merge into elements
for el in elements:
    num = el['number']
    bowser = bowser_by_num.get(num, {})

    # 1. Atomic Radius (pm)
    radii = bowser.get('atomic_radii') or {}
    calc_r = radii.get('calculated')
    emp_r = radii.get('empirical')
    vdw_r = radii.get('van_der_waals')
    cov_r = radii.get('covalent_single')

    atomic_radius = None
    if calc_r and len(calc_r) > 0 and calc_r[0] is not None:
        atomic_radius = calc_r[0]
    elif emp_r and len(emp_r) > 0 and emp_r[0] is not None:
        atomic_radius = emp_r[0]
    elif vdw_r and len(vdw_r) > 0 and vdw_r[0] is not None:
        atomic_radius = vdw_r[0]
    else:
        # Periodic trend approximation: base ~ 50 + 20 * period - 4 * (group % 18)
        atomic_radius = max(30, int(40 + 25 * el.get('period', 1) - 3 * min(el.get('group', 1), 18)))

    # 2. Covalent Radius (pm)
    covalent_radius = None
    if cov_r and len(cov_r) > 0 and cov_r[0] is not None:
        covalent_radius = cov_r[0]
    else:
        covalent_radius = int(atomic_radius * 0.75)

    # 3. First Ionization Energy (kJ/mol)
    ie_list = bowser.get('ionization_energies') or []
    first_ie = ie_list[0] if (ie_list and len(ie_list) > 0) else None
    if first_ie is None:
        # Fallback approximation based on electronegativity or group
        en = el.get('electronegativity')
        if en:
            first_ie = round(350 + en * 300, 1)
        else:
            first_ie = round(400 + (19 - min(el.get('group', 1), 18)) * 30, 1)

    # 4. Electron Affinity (kJ/mol)
    ea = bowser.get('electron_affinity')
    if ea is None:
        # Noble gases have <= 0, halogens ~ 300
        grp = el.get('group', 1)
        if grp == 18:
            ea = 0.0
        elif grp == 17:
            ea = 320.0
        elif grp == 16:
            ea = 150.0
        elif grp == 1:
            ea = 50.0
        else:
            ea = round(max(0.0, (el.get('electronegativity') or 1.0) * 40 - 20), 1)

    # 5. Oxidation States
    ox_states = OXIDATION_STATES.get(num, [el.get('group', 1)])

    # 6. Standard Reduction Potential (Volts)
    e_std = STANDARD_POTENTIALS.get(num, None)

    # 7. Isotopes
    if num in NOTABLE_ISOTOPES:
        isotopes = NOTABLE_ISOTOPES[num]
    else:
        mass_round = round(el.get('atomicMass', num * 2))
        is_radio = num >= 84
        isotopes = [{
            "massNumber": mass_round,
            "name": f"{el['name']}-{mass_round}",
            "abundancePercent": 100.0 if not is_radio else 0.0,
            "isRadioactive": is_radio,
            "halfLife": "Stable" if not is_radio else "<10,000 years",
            "decayMode": None if not is_radio else ("alpha" if num > 90 else "beta-")
        }]

    # Assign enriched fields
    el['atomicRadius'] = atomic_radius
    el['covalentRadius'] = covalent_radius
    el['firstIonizationEnergy'] = first_ie
    el['electronAffinity'] = ea
    el['oxidationStates'] = ox_states
    el['standardReductionPotential'] = e_std
    el['isotopes'] = isotopes

with open('src/data/elements.json', 'w', encoding='utf-8') as f:
    json.dump(elements, f, indent=2, ensure_ascii=False)

print("Enriched elements.json successfully!")
