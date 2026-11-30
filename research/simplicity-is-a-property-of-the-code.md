# Simplicity is a property of the code; how easy it is to read is not

Nothing is built. Sources: Hickey's talk transcripts and slides, the papers and
books named below, and the docs of the tools named below. Read 2026-11-29.

Each claim carries a label:

- **measured**: a study's result. The numbers follow.
- **argued**: a reasoned position with no data.
- **unverified**: I could not reach the primary text.

## Verdict
Hickey's split holds up, but only once you separate its two halves.

- **Simple = entanglement.** You can find it in the code alone: dependency
  cycles, propagation cost, co-change across files. It tracks defects and cost
  in the few systems studied (measured, correlational).
- **Easy = how quickly a reader understands.** Studies show this depends on
  the reader as well as the code (measured). Snippet-level metrics barely
  predict it (measured).

So "maintainability and comprehension are properties of the artifact" is half
right:

- Entanglement is a property of the code.
- Comprehension is a property of the code and its reader together.

A rule set that optimises the code should target entanglement directly. It
should stop treating "readable" or "fewer concepts to hold" as an objective
measure. Hickey himself offers no data (argued, by his own words [S1]).

## What the research changed
| You thought | The sources found |
|---|---|
| Hickey showed simple code is more reliable | He argues it from experience. His only chart: "there's no numbers on it because I just completely made it up" [S1 00:17:14] (argued) |
| Comprehension is a property of the code | It depends on code × reader: professionals had 3× the odds of understanding the same snippet [S19]; "difficulties in understanding are not just a property of the code" [S21] (measured) |
| A metric can stand in for understandability | None of 121 metrics correlated alone; combined models reach AUC 0.64 [S17, S18, S19] (measured) |
| Entanglement is too vague to measure | Structure and history measures of it track defects: core files are 26% of files but 62% of defect-related activity [S29] (measured, 2 systems) |
| Functional style (Hickey's toolkit) cuts bugs | Language-level effects are "exceedingly small" after reanalysis; Clojure −0.15 [S24, S25] (measured, bug-fix commits only) |

## 1. Hickey: what simple and easy mean
All **argued**. Quotes come from community transcripts of the videos [S1–S6].
They are not Hickey's own text.

| Term | His words |
|---|---|
| Simple | "One fold / braid … One role … One task … One concept … One dimension … But not … One instance … One operation … About lack of interleaving, not cardinality … Objective" [S2 slide 0:02:22] |
| Objective | "simple is actually an objective notion" [S1 00:03:19] |
| Easy | "Near, at hand … Near to our understanding / skill set … familiar … Near our capabilities … Easy is _relative_" [S2 slide 0:03:34] |
| Complect | "It means to interleave or entwine or braid." [S1 00:31:36] |
| Judge by artifact | "We focus on experience of use of construct (programmer convenience, programmer replaceability) Rather than the long term results of use (software quality, correctness, maintenance, change) We must assess constructs by their artifacts" [S1 slide 00:09:06] |
| Limits | "We can only hope to make reliable those things we can understand … We can only consider a few things at a time … Complexity undermines understanding" [S1 slide 00:12:14] |
| Guardrails | Tests and type checkers pass on complex code: "guardrail programming" [S1 00:15:32]. He keeps them: reasoning is needed "More than tests, types, tools, process" [S2 0:07:31] |

The "Judge by artifact" line is the user's point in Hickey's own words. He
names the artifact, not the writer's comfort, as the thing to judge.

The Dijkstra line he opens with, "Simplicity is a prerequisite for
reliability", is a paraphrase. Dijkstra wrote "simplicity is a necessary
precondition for reliability" [S7]. Elsewhere he credits the idea to Hoare
[S8] (measured: text search of the EWD archive).

### The complecting table and its simple alternatives
Verbatim from slides "The Complexity Toolkit" (00:39:28) and "The Simplicity
Toolkit" (00:42:55) [S1]:

| Complex construct → what it braids | Simple construct → how you get it |
|---|---|
| State → everything that touches it | Values → final, persistent collections |
| Objects → state, identity, value | Values |
| Methods → function and state, namespaces | Functions, Namespaces |
| var(iable)s → value, time | Managed refs → Clojure/Haskell refs |
| Inheritance → types | Polymorphism a la carte → protocols, type classes |
| Switch/matching → multiple who/what pairs | Polymorphism a la carte |
| Syntax → meaning, order | Data → maps, arrays, sets, XML, JSON |
| Imperative loops, fold → what/how | Set functions → libraries |
| Actors → what/who | Queues → libraries |
| ORM → "OMG" | Declarative data manipulation → SQL/LINQ/Datalog |
| Conditionals → why, rest of program | Rules → libraries, Prolog |
| Inconsistency | Consistency → transactions, values |

His method for abstraction is to pull a design apart along "Who, What, When,
Where, Why and How" [S1 slide 00:49:20] (argued).

### The other talks, where they bear on code rules
All **argued**.

- **Values over places.** "PLace-Oriented Programming … New information
  _replaces_ old … Born of limitations of early computers" [S3 slide 0:06:29].
  "Facts are Values … Not places … they incorporate _time_" [S3 0:45:23].
- **Change by growth, not breakage.** "Growing Your Software: Accretion,
  provide more; Relaxation, require less; Fixation, bash bugs" [S4 0:22:11].
  "Breaking Changes are _Broken_ … Avoid _breakage_ by turning it into
  _accretion_" [S4 0:41:01]. When you must break, change the name:
  "old-ns/foo-2 or new-ns/foo" [S4 0:33:39].
- **Design is decomposition.** "that's fundamentally what design is about:
  taking things apart so you can put them back together" [S5 00:03:40].
- **Types.** "static type systems yield much more heavily coupled systems",
  which he calls "just my personal experience" [S6 00:45:23]. He grants
  "Intellisense, perf optimization - yep, types help" [S6 slide 48]. He never
  says types "complect" in this talk.

## 2. Allied theory: who agrees, who disputes
| Source | Claim | Agrees with Hickey on | Label |
|---|---|---|---|
| Moseley & Marks 2006 [S9] | "the single biggest remaining cause of complexity … is state" (p.8), then control, then code volume | State and control as the main braids | argued |
| Moseley & Marks 2006 [S9] | Essential complexity is "inherent in … the problem (as seen by the users). Accidental Complexity is all the rest" (p.21) | Most complexity is accidental, so removable | argued |
| Brooks 1986 [S10] | "The complexity of software is an essential property, not an accidental one." | Disputes it. Moseley & Marks reject "his premise that most complexity remaining … is essential" [S9 p.1] | argued |
| Parnas 1972 [S11] | Begin "with a list of … design decisions which are likely to change. Each module is then designed to hide such a decision" (p.1058) | Decompose by concern. His comprehensibility verdict is "my subjective judgment" (p.1056) | argued |
| Stevens, Myers, Constantine 1974 [S12] | "Coupling is the measure of the strength of association established by a connection from one module to another" (p.117). Data connections couple less than control connections | Entanglement between parts as the thing to cut. Cohesion is called "binding" here | argued |
| Page-Jones 1992 [S13] | Connascence: two parts are connascent when a change to one forces a change to the other | Same idea as complecting, ranked by kind | unverified (paper and book unreachable) |
| Ousterhout 2021 [S14] | "Complexity is anything related to the structure of a software system that makes it hard to understand and modify the system" (§2.1) | Structure as the cause: "dependencies and obscurity" (§2.3) | argued |
| Ousterhout 2021 [S14] | "If you write a piece of code and it seems simple to you, but other people think it is complex, then it is complex." (§2.1) | **Contradicts** Hickey's "objective". For Ousterhout the reader decides | argued |
| Beck 1999 [S15] | "1. Runs all the tests. 2. Has no duplicated logic … 3. States every intention … 4. Has the fewest possible classes and methods." (p.57) | Removing duplication. "Reveals intention" is reader-relative | argued |

Notes on the table:

- **Ousterhout's reader test cuts both ways.** In his debate with him, Robert
  Martin says he "had equal 'pain and suffering' interpreting your rewrite"
  [S16]. A reader-decided definition cannot settle two readers who disagree.
- **Beck's order is unstable.** On p.109 of the same book, communication comes
  first and duplication second [S15]. The popular wording ("Passes the tests /
  Reveals intention / No duplication / Fewest elements") is Fowler's [S35].
- I found no primary-source critique of the simple/easy split. Critiques exist
  only in blogs (unverified).

## 3. Measurement
### Small-scale metrics barely predict comprehension
| Study | What it found | Label |
|---|---|---|
| Scalabrino et al. 2017 / 2019 [S17, S18] | "none of the 121 experimented metrics is able to capture code understandability" (63 developers, 444 evaluations). Every correlation found was below 0.2 | measured |
| Trockman et al. 2018 [S19] | Reanalysis of the same data: code features have "a small but significant correlation"; a combined classifier reaches AUC 0.64. Professionals had 3× the odds of understanding | measured |
| Campbell, Cognitive Complexity [S20] | "a set of simple rules for turning programmer intuition into numbers". Counts breaks in linear flow and adds for nesting. The paper gives no validation | argued |
| Muñoz Barón et al. 2020 [S22] | Cognitive Complexity vs 427 snippets from 10 studies (~24,000 evaluations), pooled r: time 0.54, correctness −0.13 (CI crosses 0), ratings −0.29, fMRI 0.00. Heterogeneity I² up to 85%. No lines-of-code baseline | measured |
| Peitek et al. 2021, fMRI [S23] | 19 people, 16 snippets. Lines of code (τ −.46 with correctness) and Halstead (−.45) beat McCabe (−.09). "textual size drives programmers' attention, and vocabulary size burdens programmers' working memory" | measured |
| Ajami et al. 2017 [S26] | 222 professionals. "for loops are significantly harder than ifs". Nesting adds little: "many nested ifs is not significantly harder" | measured |
| Gopstein et al. 2017 [S27] | 15 small C patterns ("atoms of confusion") cause misreads (p < 0.05, 73 people). Atoms made people give up 3.5× as often | measured |

### Comprehension depends on the reader
- Feitelson: "the way individual human developers perceive the code may
  actually be more important than the characteristics of the code itself … a
  comprehensive code complexity metric may therefore be impossible" [S21]
  (argued, built on his experiments).
- Self-rated experience correlated with correct answers, ρ = .539, N = 70
  [S28] (measured).
- Comprehension experiments themselves are weak: of 95 experiments, "only 37
  measure code comprehension in a single way". Many use only students [S30]
  (measured).

This is Hickey's "easy is relative", measured. It also limits the user's claim:
comprehension is not a property of the code alone.

### Entanglement across files does track defects and cost
| Measure | What it is | Evidence | Label |
|---|---|---|---|
| Logical (change) coupling [S31] | "observed identical change behavior of different elements during system evolution" | 1 telecom system, qualitative | measured, N=1 |
| Co-change prediction, ROSE [S32] | Mine which files change together | Where it made a suggestion (66% of queries): precision 29%, recall 33%, 8 projects. "One can either have precise suggestions or many suggestions, but not both" | measured |
| Change coupling vs bugs [S33] | Class-level co-change | Spearman > 0.5 with bugs, > 0.8 in Eclipse. Raw change count predicted better | measured, 3 Java systems |
| Logical vs syntactic dependencies [S34] | History-based vs import/call-based | Logical dependencies "explained most of the variance in fault proneness". Each log unit raises failure odds 2.27× | measured, 2 C projects |
| Propagation cost, from a design structure matrix [S36] | Share of files a change can reach, through transitive dependencies | Mozilla 17.35% vs Linux 5.16%; the Mozilla redesign cut it to 2.78%. No outcome data | measured, 2 products |
| Core size [S29, S37] | Share of files in the largest dependency cycle | Core files are 26% of files but 62% of defect-related activity. In one firm: 50% drops in productivity, 3× defect density | measured, 2 systems; 1 firm |
| Decoupling Level [S38] | How well the code splits into small, replaceable modules | Correlates −0.61 to −0.77 with maintenance proxies over 41 projects. Authors exclude JavaScript and sell the tool | measured |

Where this evidence is weak:

- Every result is correlational and comes from 1 to 41 systems, mostly C, C++
  and Java. None measures JavaScript or TypeScript.
- Tight clusters of files that change together had *fewer* defects [S34 §7].
  More coupling is not always worse.
- Propagation cost shrinks as file count grows [S38].
- code-maat's default thresholds (30% coupling, 5 revisions) have no stated
  basis [S39].

## 4. What a check can catch, and what needs a judge
| Idea | Mechanical check on the code | Needs a judge |
|---|---|---|
| State braids everything it touches [S1, S9] | eslint-plugin-functional `no-let`, `immutable-data`, `no-classes`, `no-this-expressions` [S40] | Whether a mutable place is the one honest model of identity over time |
| Imperative loops braid what and how [S1] | `no-loop-statements` [S40] | — |
| Conditionals braid why with the rest [S1] | `no-conditional-statements` [S40]; count of branches on one discriminant across files | Whether scattered branches form one policy that belongs in data |
| Inheritance braids types [S1] | `no-class-inheritance` [S40] | — |
| Modules braided together [S11, S12, S36] | Cycles: madge `--circular`, dependency-cruiser `circular` [S41, S42]. Propagation cost / core size: transitive closure of the import graph; no vetted JS/TS tool found | Whether a module hides one decision likely to change |
| Parts that change for different reasons [S31, S34] | code-maat `coupling` on git history; degree = shared revisions ÷ mean revisions of the pair [S39] | Whether two co-changing files share a concept (fine) or a braid (split them) |
| Breakage vs accretion [S4] | Diff the exported API: a removed export or a newly required field is breakage | Whether a new name was needed |
| Nesting and flow breaks [S20] | Cognitive Complexity score | Weak signal: tracks reading time, not correctness [S22] |
| Essential vs accidental [S9] | None | Judge, against the problem as users see it |
| Reveals intention; fewer concepts to hold [S14, S15] | None reliable [S17–S23] | Judge, and a reader-relative one: name whose reading counts |

Two limits on the judge column:

- A model judge has a correctness rate. It needs a labeled set before anyone
  trusts it (argued; this repo's CLAUDE.md, "Model-Judgment Boundaries").
- Ousterhout's reader test needs a named reader: the next maintainer of *this*
  repo. "Readable" with no reader named is unfalsifiable [S16] (argued).

### Where this meets sound's rules
One observation for the review, from reading the rule file. The corpus already
uses Hickey's word in
`sound/corpus/placement/complecting-shared-construct-split-by-reason-to-change.md`.
It defines "complected" as "change for different reasons". That is Parnas's
criterion [S11] and a history test [S31], not Hickey's braid of roles in one
construct. Its Detect line, which clusters the last N commits, is change
coupling with no threshold (argued).

## Sources
Hickey transcripts: `github.com/matthiasn/talk-transcripts/blob/master/Hickey_Rich/<file>`. Times are video time.

- [S1] Hickey, "Simple Made Easy", Strange Loop 2011. `SimpleMadeEasy.md`
- [S2] Hickey, "Simplicity Matters", RailsConf 2012. `SimplicityMatters.md`
- [S3] Hickey, "The Value of Values", GOTO Copenhagen 2012. `ValueOfValuesLong.md`
- [S4] Hickey, "Spec-ulation", Clojure/conj 2016. `Spec_ulation.md`
- [S5] Hickey, "Design, Composition and Performance", QCon SF 2013. `DesignCompositionPerformance.md`
- [S6] Hickey, "Effective Programs", Clojure/conj 2017. `EffectivePrograms.md`
- [S7] Dijkstra, EWD1175. https://www.cs.utexas.edu/~EWD/transcriptions/EWD11xx/EWD1175.html
- [S8] Dijkstra, EWD619. https://www.cs.utexas.edu/~EWD/transcriptions/EWD06xx/EWD619.html
- [S9] Moseley & Marks, "Out of the Tar Pit", 2006. http://curtclifton.net/papers/MoseleyMarks06a.pdf
- [S10] Brooks, "No Silver Bullet", UNC TR86-020, 1986; IEEE Computer 20(4), 1987. https://www.cs.unc.edu/techreports/86-020.pdf
- [S11] Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules", CACM 15(12), 1972. https://www.win.tue.nl/~wstomv/edu/2ip30/references/criteria_for_modularization.pdf
- [S12] Stevens, Myers, Constantine, "Structured Design", IBM Systems Journal 13(2), 1974. http://web.archive.org/web/20061209123335/http://www.research.ibm.com/journal/sj/132/ibmsj1302C.pdf
- [S13] Page-Jones, "Comparing techniques by means of encapsulation and connascence", CACM 35(9), 1992. DOI 10.1145/130994.131004 (not read)
- [S14] Ousterhout, *A Philosophy of Software Design*, 2nd ed., 2021, ch. 2 and §4.4
- [S15] Beck, *Extreme Programming Explained*, 1st ed., 1999, pp. 57 and 109
- [S16] Ousterhout & Martin, debate. https://github.com/johnousterhout/aposd-vs-clean-code
- [S17] Scalabrino et al., "Automatically Assessing Code Understandability: How Far Are We?", ASE 2017. https://www.cs.wm.edu/~dposhyvanyk/pubs/ASE'17-Readability.pdf
- [S18] Scalabrino et al., TSE 2019, DOI 10.1109/TSE.2019.2901468. https://www.cs.wm.edu/~denys/pubs/TSE'19-Understandability.pdf
- [S19] Trockman et al., "Automatically assessing code understandability reanalyzed: combined metrics matter", MSR 2018. https://cmustrudel.github.io/papers/msr18understandability.pdf
- [S20] Campbell, "Cognitive Complexity", SonarSource white paper v1.7. https://www.sonarsource.com/docs/CognitiveComplexity.pdf
- [S21] Feitelson, "From Code Complexity Metrics to Program Comprehension", CACM 66(5), 2023. https://www.cs.huji.ac.il/w~feit/papers/Comp23CACM.pdf
- [S22] Muñoz Barón, Wyrich, Wagner, "An Empirical Validation of Cognitive Complexity as a Measure of Source Code Understandability", ESEM 2020. https://arxiv.org/abs/2007.12520
- [S23] Peitek et al., "Program Comprehension and Code Complexity Metrics: An fMRI Study", ICSE 2021, DOI 10.1109/ICSE43902.2021.00056
- [S24] Ray et al., "A large-scale study of programming languages and code quality in GitHub", FSE 2014. https://web.cs.ucdavis.edu/~filkov/papers/lang_github.pdf
- [S25] Berger et al., "On the Impact of Programming Languages on Code Quality", TOPLAS 2019. https://arxiv.org/abs/1901.10220
- [S26] Ajami, Woodbridge, Feitelson, "Syntax, predicates, idioms — what really affects code complexity?", ICPC 2017. https://www.cs.huji.ac.il/w~feit/papers/Complexity17ICPC.pdf
- [S27] Gopstein et al., "Understanding misunderstandings in source code", FSE 2017. https://atomsofconfusion.com/papers/understanding-misunderstandings-fse-2017.pdf
- [S28] Siegmund et al., "Measuring and modeling programming experience", EMSE 2014. https://www.se.cs.uni-saarland.de/publications/docs/SiKaLi+14.pdf
- [S29] MacCormack & Sturtevant, "Technical debt and system architecture", JSS 120, 2016. https://www.hbs.edu/ris/Publication%20Files/2016-JSS%20Technical%20Debt_d793c712-5160-4aa9-8761-781b444cc75f.pdf
- [S30] Wyrich, Bogner, Wagner, "40 Years of Designing Code Comprehension Experiments", ACM CSUR 2023. https://arxiv.org/abs/2206.11102
- [S31] Gall, Hajek, Jazayeri, "Detection of Logical Coupling Based on Product Release History", ICSM 1998. https://plg.uwaterloo.ca/~migod/846/papers/gall-coupling.pdf
- [S32] Zimmermann et al., "Mining Version Histories to Guide Software Changes", TSE 31(6), 2005. https://thomas-zimmermann.com/publications/files/zimmermann-tse-2005.pdf
- [S33] D'Ambros, Lanza, Robbes, "On the Relationship Between Change Coupling and Software Defects", WCRE 2009. https://marcodambros.gitlab.io/publications/wcre09a.pdf
- [S34] Cataldo et al., "Software Dependencies, Work Dependencies, and Their Impact on Failures", TSE 35(6), 2009. https://herbsleb.org/web-pubs/pdfs/cataldo-software-2009.pdf
- [S35] Fowler, "BeckDesignRules", 2015. https://martinfowler.com/bliki/BeckDesignRules.html. Cited only for who wrote that wording
- [S36] MacCormack, Rusnak, Baldwin, "Exploring the Structure of Complex Software Designs", HBS WP 05-016 (Management Science 52(7), 2006). https://www.hbs.edu/ris/Publication%20Files/05-016.pdf
- [S37] Sturtevant, MIT PhD thesis, 2013. https://dspace.mit.edu/handle/1721.1/79551
- [S38] Mo et al., "Decoupling Level: A New Metric for Architectural Maintenance Complexity", ICSE 2016. https://www.cs.drexel.edu/~yc349/papers/2016/icse2016-DL.pdf
- [S39] code-maat README and `src/code_maat/analysis/logical_coupling.clj`. https://github.com/adamtornhill/code-maat
- [S40] eslint-plugin-functional README. https://github.com/eslint-functional/eslint-plugin-functional
- [S41] madge README. https://github.com/pahen/madge
- [S42] dependency-cruiser rules reference. https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md

<details><summary>For Agents</summary>

- Read but not cited as primary: connascence.io (secondary). Ousterhout and
  Beck were read in third-party Internet Archive scans; cite the book pages.
- Unreachable: Campbell TechDebt 2018 (DOI 10.1145/3194164.3194186); Ajami et al.
  EMSE 2019; Lavazza et al. JSS 2023 (said to find Cognitive Complexity no
  better than older metrics); the final Management Science 2006 and
  Research Policy 2012 texts (working papers read instead).
- The Sturtevant thesis full text was read at a third-party host
  (dsmsuite.github.io); only its abstract was confirmed at MIT DSpace.
- The archlens README claims propagation cost for TS/JS. It is unvetted and
  was not run.

</details>
