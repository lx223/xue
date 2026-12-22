// Whether pictures with something to say (a passage with `read`, audio with `auto`) start by themselves. True inside a
// widget, after Pip's question. False in a lesson's scenes, where Pip is already talking.
import { createContext } from "react";

export const AutoRead = createContext(false);
