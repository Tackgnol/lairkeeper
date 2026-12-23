# Lairkeeper domain language

- **Campaign turn**: one actor's change inside one campaign. It is a single transaction with its lookups and events already scoped to that campaign. In code: `CampaignTurn`.
- **Refusal**: a well-formed request that the game rules do not allow right now, such as resolving a raid with no target. The user sees why (HTTP 422).
- **Missing**: a row that does not exist in this campaign, including one that belongs to another campaign (HTTP 404).
- **Active character**: the one character a member is playing in a campaign. A character that dies or retires goes **out of play**: its sheet is kept but read-only, the member can build a new one, and only the GM can return it.
- **Open raid**: the campaign's one raid that is not resolved yet. The first planning edit or vote after a raid is resolved opens the next one.
- **Resolved raid**: a finished raid, kept as history and never edited again.
- **Ordinary raid**: a raid that neither opens the way for a pillage nor is one.
- **Setup raid**: a raid that, when it succeeds, makes one later pillaging raid possible. It may target a different faction.
- **Pillaging raid**: a raid against a faction above the dungeon's tier. Any attempt uses up the setup raid. Success drops the target a tier at once, and raises the dungeon's tier when the next Count Loot step is finished.
- **Invasion**: adventurers moving through the dungeon room by room. A campaign has at most one running; an ended one is kept as history.
- **Defense**: a lock, trap, trick or creature in a room. It is **sprung** when its roll is asked for or made, and counts as used from then until the next invasion starts.
- **Repeated defense**: a defense whose kind was already sprung in this invasion, in any room. It rolls one die fewer.
- **Duty**: the member who rolls for a defense. A **duty request** asks them to roll and fixes the dice at that moment; only they or the GM can see or answer it. A defense has at most one waiting request, which is **cancelled** if the invasion ends first.
- **Recovery**: the first step of a cycle. For active characters, reaching it clears stress, shock and bloodied, and refreshes supply and once-per-cycle things. It also **attracts** at most one placeholder creature per cycle, to the lowest-tier finished creature lair that is empty. Braineaters keep their stress, because only feasting clears it.
- **Fallout**: a cycle's **calamity** (from the dungeon logic review) or **blowback** (from the raid plan review). Each cycle has one of each, and its review sets the dice.
- **Pocketed fallout**: a recorded minor or major fallout the GM holds back for later. Each one is pocketed at most once.
