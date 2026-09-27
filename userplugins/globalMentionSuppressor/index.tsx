/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Ghost
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

export default definePlugin({
    name: "GlobalMentionSuppressor",
    description:
        "Globally suppress @everyone, @here, and role mentions with per-server overrides.",
    authors: [
        {
            name: "Haiqa Shahzad",
            id: 0n,
        },
    ],
});