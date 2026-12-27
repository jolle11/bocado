import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { loadAllLanguages } from "./lib/i18n";

await loadAllLanguages();

// Sin `globals: true` Testing Library no limpia el DOM entre tests.
afterEach(() => cleanup());
