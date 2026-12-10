// Rules for the less-obvious actions, movement and hazards, from the SRD 5.2.1 Rules Glossary.
// `text` is the SRD wording (run-in headings marked **bold**; reference tables as "**Skill:** use" lines),
// taken from a transcription at https://rules.omnisgm.com/en/dnd/srd-5.2/rules-glossary/ and checked by hand.
// `summary` is this app's own one-line reminder, not SRD text.
// Licensed CC-BY-4.0; the SRD attribution is in the page footer.

export interface ActionRule {
  id: string
  name: string
  summary: string
  text: string
}

export interface ActionRuleGroup {
  id: string
  label: string
  rules: ActionRule[]
}

export const ACTION_RULE_GROUPS: ActionRuleGroup[] = [
  {
    "id": "grapple",
    "label": "Grapple & Shove",
    "rules": [
      {
        "id": "unarmed-strike",
        "name": "Unarmed Strike",
        "summary": "Damage, Grapple or Shove. Grapple and Shove: the target makes a STR or DEX save (its choice) against 8 + STR mod + PB.",
        "text": "Instead of using a weapon to make a melee attack, you can use a punch, kick, headbutt, or similar forceful blow. In game terms, this is an Unarmed Strike—a melee attack that involves you using your body to damage, grapple, or shove a target within 5 feet of you.\nWhenever you use your Unarmed Strike, choose one of the following options for its effect.\n**Damage.** You make an attack roll against the target. Your bonus to the roll equals your Strength modifier plus your Proficiency Bonus. On a hit, the target takes Bludgeoning damage equal to 1 plus your Strength modifier.\n**Grapple.** The target must succeed on a Strength or Dexterity saving throw (it chooses which), or it has the Grappled condition. The DC for the saving throw and any escape attempts equals 8 plus your Strength modifier and Proficiency Bonus. This grapple is possible only if the target is no more than one size larger than you and if you have a hand free to grab it. See also “Grappling.”\n**Shove.** The target must succeed on a Strength or Dexterity saving throw (it chooses which), or you either push it 5 feet away or cause it to have the Prone condition. The DC for the saving throw equals 8 plus your Strength modifier and Proficiency Bonus. This shove is possible only if the target is no more than one size larger than you."
      },
      {
        "id": "grappling",
        "name": "Grappling",
        "summary": "Escaping takes an action: an Athletics or Acrobatics check against the escape DC. One grapple per hand.",
        "text": "A creature can grapple another creature. Characters typically grapple by using an Unarmed Strike. Many monsters have special attacks that allow them to quickly grapple prey. However a grapple is initiated, it follows these rules. See also “Unarmed Strike” and “Grappled.”\n**Grappled Condition.** Successfully grappling a creature gives it the Grappled condition.\n**One Grapple per Hand.** A creature must have a hand free to grapple another creature. Some stat blocks and game effects allow a creature to grapple using a tentacle, a maw, or another body part. Whatever part a grappler uses, it can grapple only one creature at a time with that part, and the grappler can’t use that part to target another creature unless it ends the grapple.\n**Ending a Grapple.** A Grappled creature can use its action to make a Strength (Athletics) or Dexterity (Acrobatics) check against the grapple’s escape DC, ending the condition on itself on a success. The condition also ends if the grappler has the Incapacitated condition or if the distance between the Grappled target and the grappler exceeds the grapple’s range. In addition, the grappler can release the target at any time (no action required)."
      }
    ]
  },
  {
    "id": "actions",
    "label": "Actions",
    "rules": [
      {
        "id": "help",
        "name": "Help",
        "summary": "Advantage on an ally’s next check with your skill, or on the next attack against an enemy within 5 ft. of you.",
        "text": "When you take the Help action, you do one of the following.\n**Assist an Ability Check.** Choose one of your skill or tool proficiencies and one ally who is near enough for you to assist verbally or physically when they make an ability check. That ally has Advantage on the next ability check they make with the chosen skill or tool. This benefit expires if the ally doesn’t use it before the start of your next turn. The GM has final say on whether your assistance is possible.\n**Assist an Attack Roll.** You momentarily distract an enemy within 5 feet of you, giving Advantage to the next attack roll by one of your allies against that enemy. This benefit expires at the start of your next turn."
      },
      {
        "id": "hide",
        "name": "Hide",
        "summary": "DC 15 Stealth while Heavily Obscured or behind three-quarters cover, out of sight. You’re Invisible; your total is the DC to find you.",
        "text": "With the Hide action, you try to hide yourself. To do so, you must succeed on a DC 15 Dexterity (Stealth) check while you’re Heavily Obscured or behind Three-Quarters Cover or Total Cover, and you must be out of any enemy’s line of sight; if you can see a creature, you can discern whether it can see you.\nOn a successful check, you have the Invisible condition while hidden. Make note of your check’s total, which is the DC for a creature to find you with a Wisdom (Perception) check.\nYou stop being hidden immediately after any of the following occurs: you make a sound louder than a whisper, an enemy finds you, you make an attack roll, or you cast a spell with a Verbal component."
      },
      {
        "id": "ready",
        "name": "Ready",
        "summary": "Choose a trigger and an action (or a move); take it as a Reaction. A readied spell needs Concentration.",
        "text": "You take the Ready action to wait for a particular circumstance before you act. To do so, you take this action on your turn, which lets you act by taking a Reaction before the start of your next turn.\nFirst, you decide what perceivable circumstance will trigger your Reaction. Then, you choose the action you will take in response to that trigger, or you choose to move up to your Speed in response to it. Examples include “If the cultist steps on the trapdoor, I’ll pull the lever that opens it,” and “If the zombie steps next to me, I move away.”\nWhen the trigger occurs, you can either take your Reaction right after the trigger finishes or ignore the trigger.\nWhen you Ready a spell, you cast it as normal (expending any resources used to cast it) but hold its energy, which you release with your Reaction when the trigger occurs. To be readied, a spell must have a casting time of an action, and holding on to the spell’s magic requires Concentration, which you can maintain up to the start of your next turn. If your Concentration is broken, the spell dissipates without taking effect."
      },
      {
        "id": "influence",
        "name": "Influence",
        "summary": "Willing: it complies. Unwilling: it doesn’t. Hesitant: a check against DC 15 or the monster’s INT score, whichever is higher.",
        "text": "With the Influence action, you urge a monster to do something. Describe or roleplay how you’re communicating with the monster. Are you trying to deceive, intimidate, amuse, or gently persuade? The GM then determines whether the monster feels willing, unwilling, or hesitant due to your interaction; this determination establishes whether an ability check is necessary, as explained below.\n**Willing.** If your urging aligns with the monster’s desires, no ability check is necessary; the monster fulfills your request in a way it prefers.\n**Unwilling.** If your urging is repugnant to the monster or counter to its alignment, no ability check is necessary; it doesn’t comply.\n**Hesitant.** If you urge the monster to do something that it is hesitant to do, you must make an ability check, which is affected by the monster’s attitude: Indifferent, Friendly, or Hostile, each of which is defined in this glossary. The Influence Checks table suggests which ability check to make based on how you’re interacting with the monster. The GM chooses the check, which has a default DC equal to 15 or the monster’s Intelligence score, whichever is higher. On a successful check, the monster does as urged. On a failed check, you must wait 24 hours (or a duration set by the GM) before urging it in the same way again.\n**Charisma (Deception):** Deceiving a monster that understands you\n**Charisma (Intimidation):** Intimidating a monster\n**Charisma (Performance):** Amusing a monster\n**Charisma (Persuasion):** Persuading a monster that understands you\n**Wisdom (Animal Handling):** Gently coaxing a Beast or Monstrosity"
      },
      {
        "id": "search",
        "name": "Search",
        "summary": "A Wisdom check: Insight, Medicine, Perception or Survival.",
        "text": "When you take the Search action, you make a Wisdom check to discern something that isn’t obvious. The Search table suggests which skills are applicable when you take this action, depending on what you’re trying to detect.\n**Insight:** Creature’s state of mind\n**Medicine:** Creature’s ailment or cause of death\n**Perception:** Concealed creature or object\n**Survival:** Tracks or food"
      },
      {
        "id": "study",
        "name": "Study",
        "summary": "An Intelligence check: Arcana, History, Investigation, Nature or Religion.",
        "text": "When you take the Study action, you make an Intelligence check to study your memory, a book, a clue, or another source of knowledge and call to mind an important piece of information about it.\nThe Areas of Knowledge table suggests which skills are applicable to various areas of knowledge.\n**Arcana:** Spells, magic items, eldritch symbols, magical traditions, planes of existence, and certain creatures (Aberrations, Constructs, Elementals, Fey, and Monstrosities)\n**History:** Historic events and people, ancient civilizations, wars, and certain creatures (Giants and Humanoids)\n**Investigation:** Traps, ciphers, riddles, and gadgetry\n**Nature:** Terrain, flora, weather, and certain creatures (Beasts, Dragons, Oozes, and Plants)\n**Religion:** Deities, religious hierarchies and rites, holy symbols, cults, and certain creatures (Celestials, Fiends, and Undead)"
      },
      {
        "id": "utilize",
        "name": "Utilize",
        "summary": "Use an object that needs an action, such as pulling a lever.",
        "text": "You normally interact with an object while doing something else, such as when you draw a sword as part of the Attack action. When an object requires an action for its use, you take the Utilize action."
      },
      {
        "id": "dodge",
        "name": "Dodge",
        "summary": "Attacks against you have Disadvantage and you have Advantage on DEX saves. Lost if Incapacitated or Speed 0.",
        "text": "If you take the Dodge action, you gain the following benefits: until the start of your next turn, any attack roll made against you has Disadvantage if you can see the attacker, and you make Dexterity saving throws with Advantage.\nYou lose these benefits if you have the Incapacitated condition or if your Speed is 0."
      },
      {
        "id": "disengage",
        "name": "Disengage",
        "summary": "Your movement provokes no Opportunity Attacks for the rest of the turn.",
        "text": "If you take the Disengage action, your movement doesn’t provoke Opportunity Attacks for the rest of the current turn."
      },
      {
        "id": "opportunity-attacks",
        "name": "Opportunity Attacks",
        "summary": "Reaction: one melee attack when a creature you can see leaves your reach by its own movement or action.",
        "text": "You can make an Opportunity Attack when a creature that you can see leaves your reach using its action, its Bonus Action, its Reaction, or one of its speeds. To make the Opportunity Attack, take a Reaction to make one melee attack with a weapon or an Unarmed Strike against the provoking creature. The attack occurs right before the creature leaves your reach. See also “Playing the Game” (“Combat”)."
      }
    ]
  },
  {
    "id": "movement",
    "label": "Movement",
    "rules": [
      {
        "id": "long-jump",
        "name": "Long Jump",
        "summary": "Up to your STR score in feet after a 10 ft. run-up; half that standing.",
        "text": "When you make a Long Jump, you leap horizontally a number of feet up to your Strength score if you move at least 10 feet immediately before the jump. When you make a standing Long Jump, you can leap only half that distance. Either way, each foot you jump costs a foot of movement.\nIf you land in Difficult Terrain, you must succeed on a DC 10 Dexterity (Acrobatics) check or have the Prone condition.\nThis Long Jump rule assumes that the height of the jump doesn’t matter, such as a jump across a stream or chasm. At your GM’s option, you must succeed on a DC 10 Strength (Athletics) check to clear a low obstacle (no taller than a quarter of the jump’s distance), such as a hedge or low wall. Otherwise, you hit the obstacle."
      },
      {
        "id": "high-jump",
        "name": "High Jump",
        "summary": "3 + STR mod feet after a 10 ft. run-up; half that standing.",
        "text": "When you make a High Jump, you leap into the air a number of feet equal to 3 plus your Strength modifier (minimum of 0 feet) if you move at least 10 feet on foot immediately before the jump. When you make a standing High Jump, you can jump only half that distance. Either way, each foot of the jump costs a foot of movement.\nYou can extend your arms half your height above yourself during the jump. Thus, you can reach a distance equal to the height of the jump plus 1½ times your height."
      },
      {
        "id": "climbing",
        "name": "Climbing",
        "summary": "Each foot costs 1 extra (2 in Difficult Terrain) unless you have a Climb Speed. Hard climbs: DC 15 Athletics.",
        "text": "While you’re climbing, each foot of movement costs 1 extra foot (2 extra feet in Difficult Terrain). You ignore this extra cost if you have a Climb Speed and use it to climb.\nAt the GM’s option, climbing a slippery surface or one with few handholds might require a successful DC 15 Strength (Athletics) check."
      },
      {
        "id": "swimming",
        "name": "Swimming",
        "summary": "Each foot costs 1 extra (2 in Difficult Terrain) unless you have a Swim Speed. Rough water: DC 15 Athletics.",
        "text": "While you’re swimming, each foot of movement costs 1 extra foot (2 extra feet in Difficult Terrain). You ignore this extra cost if you have a Swim Speed and use it to swim. At the GM’s option, moving any distance in rough water might require a successful DC 15 Strength (Athletics) check."
      },
      {
        "id": "crawling",
        "name": "Crawling",
        "summary": "Each foot costs 1 extra (2 in Difficult Terrain).",
        "text": "While you’re crawling, each foot of movement costs 1 extra foot (2 extra feet in Difficult Terrain). See also “Speed.”"
      }
    ]
  },
  {
    "id": "hazards",
    "label": "Hazards & More",
    "rules": [
      {
        "id": "falling",
        "name": "Falling",
        "summary": "1d6 Bludgeoning per 10 ft. (max 20d6), and you land Prone. Into water: DC 15 check halves the damage.",
        "text": "A creature that falls takes 1d6 Bludgeoning damage at the end of the fall for every 10 feet it fell, to a maximum of 20d6. When the creature lands, it has the Prone condition unless it avoids taking any damage from the fall.\nA creature that falls into water or another liquid can use its Reaction to make a DC 15 Strength (Athletics) or Dexterity (Acrobatics) check to hit the surface head or feet first. On a successful check, any damage resulting from the fall is halved."
      },
      {
        "id": "suffocation",
        "name": "Suffocation",
        "summary": "Hold your breath 1 + CON mod minutes (min 30 seconds), then gain 1 Exhaustion level each turn.",
        "text": "A creature can hold its breath for a number of minutes equal to 1 plus its Constitution modifier (minimum of 30 seconds) before suffocation begins. When a creature runs out of breath or is choking, it gains 1 Exhaustion level at the end of each of its turns. When a creature can breathe again, it removes all levels of Exhaustion it gained from suffocating."
      },
      {
        "id": "knocking-out",
        "name": "Knocking Out a Creature",
        "summary": "A melee hit that would drop a creature to 0 HP can leave it at 1 HP and Unconscious instead.",
        "text": "When you would reduce a creature to 0 Hit Points with a melee attack, you can instead reduce the creature to 1 Hit Point. The creature then has the Unconscious condition and starts a Short Rest.\nThe creature remains Unconscious until it regains any Hit Points or until someone uses an action to administer first aid to it, which requires a successful DC 10 Wisdom (Medicine) check."
      },
      {
        "id": "improvised-weapons",
        "name": "Improvised Weapons",
        "summary": "1d4 damage, no proficiency bonus, thrown 20/60 ft.",
        "text": "An improvised weapon is an object wielded as a makeshift weapon, such as broken glass, a table leg, or a frying pan. A Simple or Martial weapon also counts as an improvised weapon if it’s wielded in a way contrary to its design; if you use a Ranged weapon to make a melee attack or throw a Melee weapon that lacks the Thrown property, the weapon counts as an improvised weapon. An improvised weapon follows the rules below.\n**Proficiency.** Don’t add your Proficiency Bonus to attack rolls with an improvised weapon.\n**Damage.** On a hit, the weapon deals 1d4 damage of a type the GM thinks is appropriate for the object.\n**Range.** If you throw the weapon, it has a normal range of 20 feet and a long range of 60 feet.\n**Weapon Equivalents.** If an improvised weapon resembles a Simple or Martial weapon, the GM may say it functions as that weapon and uses that weapon’s rules. For example, the GM could treat a table leg as a Club."
      }
    ]
  }
]
