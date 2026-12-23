// Lines from the live Cune-IIIF-orm sign annotations (December 2026), with all their annotations,
// selected with scripts/extract-annotated-lines.mjs and checked by hand.
// Positions are [part, line, sign, text]; texts are compared with normalizeSignText.
//
// Dropped candidates, because the annotations do not follow the current ATF:
// - annotated on an older reading (annotation texts that do not occur in the line): O.0124 3,
//   O.0128 1 and 9, O.0134 1, O.0158 3 and 12, O.0218 12, O.0222 1 and 2, O.0223 1, O.0224 2 (twice),
//   10 and 13, O.0225 12, O.0226 1' and 9', O.0228 4, 5 and 6
// - ATF imprecisions (see the README): O.5023 8 (BURANUN written as one sign, annotated as UD.KIB.NUN),
//   O.0183 2 (MARDUK annotated as AMAR.UTU), O.0189 3 (SA10(|NINDA2.A.AN?|) annotated as one sign),
//   BTT13 5' (e-e/ia-ia meant as "e-e or ia-ia")
// - annotation slips: O.0223 4 (two signs with position 1), O.0335 2 and 10 ({pn} annotated as {I})
// - counted differently from the rest of the data: O.0189 1 (word divider : not counted; O.0121 7' counts it),
//   O.0218 10 (gap not counted)
// - O.3859 is left out until its ATF line numbers follow the tablet's surfaces.

export type AnnotatedLine = {
  tablet: string
  atf: string
  signs: [part: string, line: number, sign: number, text: string][]
}

export const ANNOTATED_LINES: AnnotatedLine[] = [
  // compound qualifier
  {
    tablet: "O.0136",
    atf: "@obverse\n4. {I}{d#}za#-ba4-ba4-SIPA(|PA#.LU|)",
    signs: [["obverse", 4, 1, "{I}"], ["obverse", 4, 4, "ba4"], ["obverse", 4, 5, "ba4"], ["obverse", 4, 7, "LU"]],
  },
  // compound qualifier
  {
    tablet: "O.0218",
    atf: "@reverse\n5. IN.PA3(|IGI.RU|).DE3.ESZ ",
    signs: [["reverse", 5, 1, "IN"], ["reverse", 5, 2, "IGI"], ["reverse", 5, 3, "RU"], ["reverse", 5, 4, "DE3"], ["reverse", 5, 5, "ESZ"]],
  },
  // compound qualifier, <BA> counted
  {
    tablet: "O.0218",
    atf: "@top\n1. ITI AB.<BA>.E3(|UD.DU|) 4(disz)? ",
    signs: [["top", 1, 1, "ITI"], ["top", 1, 2, "AB"], ["top", 1, 4, "UD"], ["top", 1, 5, "DU"], ["top", 1, 6, "4(disz)?"]],
  },
  // compound qualifier, determinative list
  {
    tablet: "O.0341",
    atf: "@obverse\n6. {pn,d}MAR.TU-ILLAT(|KASKAL.KUR|)-su2",
    signs: [["obverse", 6, 1, "pn"], ["obverse", 6, 2, "d"], ["obverse", 6, 3, "MAR"], ["obverse", 6, 4, "TU"], ["obverse", 6, 5, "KASKAL"], ["obverse", 6, 6, "KUR"], ["obverse", 6, 7, "su2"]],
  },
  // correction of a number
  {
    tablet: "BTT04",
    atf: "@obverse\n1. [A].RA2# 1!(2) 1? 7 ",
    signs: [["obverse", 1, 3, "1!(2)"], ["obverse", 1, 5, "7"]],
  },
  // correction with two signs
  {
    tablet: "O.0135",
    atf: "@reverse\n7. ITI ZIZ2.AM3!(A.<AN>) MU US2-SA ",
    signs: [["reverse", 7, 1, "ITI"], ["reverse", 7, 2, "ZIZ2"], ["reverse", 7, 3, "A"], ["reverse", 7, 5, "MU"], ["reverse", 7, 6, "US2"], ["reverse", 7, 7, "SA"]],
  },
  // correction with one sign
  {
    tablet: "O.0140",
    atf: "@reverse\n3. KU3#.BABBAR# in-na-pa#-al#-u!(asz)?",
    signs: [["reverse", 3, 3, "in"], ["reverse", 3, 4, "na"], ["reverse", 3, 7, "u!(asz)?"]],
  },
  // correction of a qualified number
  {
    tablet: "O.0138",
    atf: "@top\n1. ITI SZE.KIN.<KU5> U4.3(u)!(4(u)).KAM ",
    signs: [["top", 1, 1, "ITI"], ["top", 1, 2, "SZE"], ["top", 1, 3, "KIN"], ["top", 1, 5, "U4"], ["top", 1, 6, "3(u)!(4(u))"], ["top", 1, 7, "KAM"]],
  },
  // reordering: UD:KIB is written KIB, UD on the tablet
  {
    tablet: "O.0139",
    atf: "@reverse\n11\u2019. sza i-na ZIMBIR(|UD:KIB.NUN|)#{ki#} a-na E2.GAL ",
    signs: [["reverse", 11, 1, "sza"], ["reverse", 11, 2, "i"], ["reverse", 11, 3, "na"], ["reverse", 11, 4, "KIB"], ["reverse", 11, 5, "UD"], ["reverse", 11, 6, "NUN"], ["reverse", 11, 8, "a"], ["reverse", 11, 9, "na"], ["reverse", 11, 10, "E2"]],
  },
  // exclamation flag
  {
    tablet: "O.0135",
    atf: "@reverse\n6. I3.AG2.E.NE!",
    signs: [["reverse", 6, 1, "I3"], ["reverse", 6, 2, "AG2"], ["reverse", 6, 3, "E"], ["reverse", 6, 4, "NE!"]],
  },
  // t, is a letter
  {
    tablet: "BTT13",
    atf: "@obverse\n3. i-na t,u3-ba-ti#-szu-[nu?]",
    signs: [["obverse", 3, 1, "i"], ["obverse", 3, 2, "na"], ["obverse", 3, 3, "t,u3"], ["obverse", 3, 4, "ba"], ["obverse", 3, 6, "szu"]],
  },
  // s, is a letter
  {
    tablet: "O.0123",
    atf: "@obverse\n5. TUR.RA [a]-s,i?-la-as?#",
    signs: [["obverse", 5, 1, "TUR"], ["obverse", 5, 2, "RA"], ["obverse", 5, 4, "s,i?"], ["obverse", 5, 5, "la"]],
  },
  // s, is a letter
  {
    tablet: "O.0127",
    atf: "@obverse\n9. [GIRI3 s,i-li2]-{d}ISZKUR",
    signs: [["obverse", 9, 4, "{d}"], ["obverse", 9, 5, "ISZKUR"]],
  },
  // alternatives, typographic prime
  {
    tablet: "BTT13",
    atf: "@reverse\n3\u2019. IGI i-ri/zi/gi-x-masz-x? ",
    signs: [["reverse", 3, 1, "IGI"], ["reverse", 3, 2, "i"], ["reverse", 3, 5, "masz"]],
  },
  // alternative
  {
    tablet: "O.0124",
    atf: "@reverse\n3. a-na du?-ra?-ar-ba/ku [x?]",
    signs: [["reverse", 3, 1, "a"], ["reverse", 3, 2, "na"], ["reverse", 3, 3, "du?"], ["reverse", 3, 4, "ra?"], ["reverse", 3, 5, "ar"], ["reverse", 3, 6, "ba/ku"]],
  },
  // alternatives
  {
    tablet: "O.0153",
    atf: "@obverse\n2. {I}{d}UTU-is/it/am?-ia?-szi/ti",
    signs: [["obverse", 2, 1, "{I}"], ["obverse", 2, 2, "{d}"], ["obverse", 2, 3, "UTU"], ["obverse", 2, 5, "ia?"], ["obverse", 2, 6, "szi/ti"]],
  },
  // alternative after a number
  {
    tablet: "O.0153",
    atf: "@obverse\n5. e-zu!(ba)-ub 5(disz)/ia2-a-im?",
    signs: [["obverse", 5, 1, "e"], ["obverse", 5, 2, "zu!(ba)"], ["obverse", 5, 3, "ub"], ["obverse", 5, 4, "5(disz)/ia2"], ["obverse", 5, 5, "a"]],
  },
  // alternative, annotated as its first reading
  {
    tablet: "O.0219",
    atf: "@reverse\n10. IGI a-hu-szi-na DUMU {d}EN.ZU/LIL2-GAL?.ZU? ",
    signs: [["reverse", 10, 1, "igi"], ["reverse", 10, 2, "a"], ["reverse", 10, 3, "hu"], ["reverse", 10, 4, "szi"], ["reverse", 10, 5, "na"], ["reverse", 10, 6, "dumu"], ["reverse", 10, 7, "{d}"], ["reverse", 10, 8, "en"], ["reverse", 10, 9, "zu"], ["reverse", 10, 10, "gal"], ["reverse", 10, 11, "zu"]],
  },
  // fraction
  {
    tablet: "O.0126",
    atf: "@obverse\n1. 4(disz)?# 1/3(disz)?# SAR E2.DU3.A#",
    signs: [["obverse", 1, 1, "4(disz)?"], ["obverse", 1, 2, "1/3(disz)?"], ["obverse", 1, 3, "SAR"], ["obverse", 1, 4, "E2"], ["obverse", 1, 5, "DU3"], ["obverse", 1, 6, "A"]],
  },
  // fraction
  {
    tablet: "O.0136",
    atf: "@obverse\n1. 1/2(disz)# GIN2 1(u) SZE KU3.BABBAR MASZ2# GA2#.GA2#.DAM?# ",
    signs: [["obverse", 1, 1, "1/2(disz)"], ["obverse", 1, 2, "GIN2"], ["obverse", 1, 3, "1(u)"], ["obverse", 1, 4, "SZE"], ["obverse", 1, 5, "KU3"], ["obverse", 1, 6, "BABBAR"]],
  },
  // in-word line break
  {
    tablet: "O.0124",
    atf: "@reverse\n8. usz-ta-ab-ti?-ka?#;-x#",
    signs: [["reverse", 8, 1, "usz"], ["reverse", 8, 2, "ta"], ["reverse", 8, 3, "ab"], ["reverse", 8, 4, "ti?"], ["reverse", 8, 6, "x"]],
  },
  // in-word line break
  {
    tablet: "O.0219",
    atf: "@reverse\n9. IGI ib-ni-ir3-ra DUMU i3-li2-ba-asz-;ur?-la-ku ",
    signs: [["reverse", 9, 1, "igi"], ["reverse", 9, 2, "ib"], ["reverse", 9, 3, "ni"], ["reverse", 9, 4, "ir3"], ["reverse", 9, 5, "ra"], ["reverse", 9, 6, "dumu"], ["reverse", 9, 7, "i3"], ["reverse", 9, 8, "li2"], ["reverse", 9, 9, "ba"], ["reverse", 9, 10, "asz"], ["reverse", 9, 11, "ur"], ["reverse", 9, 12, "la"], ["reverse", 9, 13, "ku"]],
  },
  // gaps and in-word line break
  {
    tablet: "O.0156",
    atf: "@reverse\n4. i-na li-bi-im GAR?# [...]; [...]",
    signs: [["reverse", 4, 1, "i"], ["reverse", 4, 2, "na"], ["reverse", 4, 3, "li"], ["reverse", 4, 4, "bi"], ["reverse", 4, 5, "im"], ["reverse", 4, 6, "GAR?"]],
  },
  // gap inside a word
  {
    tablet: "O.0219",
    atf: "@top\n1. [MU {gisz}]GU#.ZA BARA2? {d}NIN.[...];-RE ",
    signs: [["top", 1, 4, "za"], ["top", 1, 5, "bara2"], ["top", 1, 6, "{d}"], ["top", 1, 7, "nin"], ["top", 1, 9, "re"]],
  },
  // gap at the end of a word
  {
    tablet: "BTT08",
    atf: "@obverse\n2. KI INIM-{d}a-a LUKUR?#-[...] ",
    signs: [["obverse", 2, 1, "KI"], ["obverse", 2, 2, "INIM"], ["obverse", 2, 3, "{d}"], ["obverse", 2, 4, "a"], ["obverse", 2, 5, "a"]],
  },
  // gap as a word
  {
    tablet: "BTT08",
    atf: "@obverse\n4. {pn}mu-tu-DINGIR# [...] ",
    signs: [["obverse", 4, 1, "{pn}"], ["obverse", 4, 2, "mu"], ["obverse", 4, 3, "tu"], ["obverse", 4, 4, "DINGIR"]],
  },
  // ellipsis gap
  {
    tablet: "O.0219",
    atf: "@top\n2. [\u2026] MU#.NA.DIM2",
    signs: [["top", 2, 2, "mu"], ["top", 2, 3, "na"], ["top", 2, 4, "dim2"]],
  },
  // determinative list
  {
    tablet: "O.0151",
    atf: "@obverse\n7. {pn,d}UTU-bi?-ra?-ab? DUMU? {d}UTU-x-x ",
    signs: [["obverse", 7, 1, "pn"], ["obverse", 7, 2, "d"], ["obverse", 7, 3, "UTU"], ["obverse", 7, 4, "bi?"], ["obverse", 7, 5, "ra?"], ["obverse", 7, 6, "ab?"], ["obverse", 7, 7, "DUMU?"], ["obverse", 7, 8, "{d}"], ["obverse", 7, 9, "UTU"]],
  },
  // determinative list, typographic prime
  {
    tablet: "O.0151",
    atf: "@reverse\n7\u2019. [...] {pn,d}UTU-bi-ra-x# [...]",
    signs: [["reverse", 7, 2, "pn"], ["reverse", 7, 3, "d"], ["reverse", 7, 4, "UTU"], ["reverse", 7, 5, "bi"], ["reverse", 7, 6, "ra"]],
  },
  // no-break spaces
  {
    tablet: "O.0129",
    atf: "@obverse\n1. 2(ban2) ZI3.DA na-bi-[{d}]EN#.ZU?# \u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0 \u00a0",
    signs: [["obverse", 1, 1, "2(ban2)"], ["obverse", 1, 2, "ZI3"], ["obverse", 1, 3, "DA"], ["obverse", 1, 4, "na"], ["obverse", 1, 5, "bi"]],
  },
  // narrow no-break space, bracket in a determinative
  {
    tablet: "O.0140",
    atf: "@bottom\n1. {pn}{d}UTU-{[d]}EN#.LIL2-i3-li2-ma\u202f ",
    signs: [["bottom", 1, 1, "{pn}"], ["bottom", 1, 2, "{d}"], ["bottom", 1, 3, "UTU"], ["bottom", 1, 6, "LIL2"], ["bottom", 1, 7, "i3"], ["bottom", 1, 8, "li2"], ["bottom", 1, 9, "ma"]],
  },
  // typographic prime
  {
    tablet: "BTT08",
    atf: "@left\n1\u2019. MU {gisz}GU.ZA [...]",
    signs: [["left", 1, 1, "MU"], ["left", 1, 2, "{gisz}"], ["left", 1, 3, "GU"], ["left", 1, 4, "ZA"]],
  },
  // typographic prime
  {
    tablet: "O.0126",
    atf: "@reverse\n1\u2019. U4.KUR2.SZE3 LU2.LU2.RA?# [...] ",
    signs: [["reverse", 1, 1, "U4"], ["reverse", 1, 2, "KUR2"], ["reverse", 1, 3, "SZE3"], ["reverse", 1, 4, "LU2"], ["reverse", 1, 5, "LU2"]],
  },
]
