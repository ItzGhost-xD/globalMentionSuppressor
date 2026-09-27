/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Ghost
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addContextMenuPatch, findGroupChildrenByChildId } from "@api/ContextMenu";
import { DataStore } from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { Guild } from "@vencord/discord-types";
import { Menu } from "@webpack/common";

const settings = definePluginSettings({
    suppressEveryone: {
        type: OptionType.BOOLEAN,
        description: "Suppress @everyone and @here mentions globally",
        default: true,
    },

    suppressRoles: {
        type: OptionType.BOOLEAN,
        description: "Suppress role mentions globally",
        default: true,
    },

    showSuppressedInInbox: {
        type: OptionType.BOOLEAN,
        description: "Show suppressed mentions in Inbox",
        default: true,
    },

    suppressNotificationsOnly: {
        type: OptionType.BOOLEAN,
        description: "Suppress mention notifications without changing message visibility",
        default: false,
    },
});

type OverrideMode = "global" | "suppress" | "allow";

interface GuildOverride {
    mode: OverrideMode;
}

const OVERRIDES_KEY = "GlobalMentionSuppressor.guildOverrides";

let guildOverrides: Record<string, GuildOverride> = {};

async function loadOverrides() {
    guildOverrides =
        (await DataStore.get<Record<string, GuildOverride>>(OVERRIDES_KEY)) ?? {};
}

async function saveOverrides() {
    await DataStore.set(OVERRIDES_KEY, guildOverrides);
}

function getGuildOverride(guildId: string): OverrideMode {
    return guildOverrides[guildId]?.mode ?? "global";
}

async function setGuildOverride(guildId: string, mode: OverrideMode) {
    if (mode === "global") {
        delete guildOverrides[guildId];
    } else {
        guildOverrides[guildId] = { mode };
    }

    await saveOverrides();
}

function getEffectiveEveryone(guildId: string): boolean {
    const mode = getGuildOverride(guildId);

    if (mode === "suppress") return true;
    if (mode === "allow") return false;

    return settings.store.suppressEveryone;
}

function getEffectiveRoles(guildId: string): boolean {
    const mode = getGuildOverride(guildId);

    if (mode === "suppress") return true;
    if (mode === "allow") return false;

    return settings.store.suppressRoles;
}

function addMenuItem(
    children: any[],
    guild: Guild,
) {
    const existingGroup = findGroupChildrenByChildId("global-mention-suppressor", children);

    if (existingGroup) return;

    const currentMode = getGuildOverride(guild.id);

    children.push(
        <Menu.MenuGroup>
            <Menu.MenuItem
                id="global-mention-suppressor"
                label="Mention Suppression"
            >
                <Menu.MenuRadioItem
                    id="global-mention-suppressor-global"
                    label="Use global setting"
                    group="global-mention-suppressor-mode"
                    checked={currentMode === "global"}
                    action={() => setGuildOverride(guild.id, "global")}
                />

                <Menu.MenuRadioItem
                    id="global-mention-suppressor-suppress"
                    label="Suppress mentions"
                    group="global-mention-suppressor-mode"
                    checked={currentMode === "suppress"}
                    action={() => setGuildOverride(guild.id, "suppress")}
                />

                <Menu.MenuRadioItem
                    id="global-mention-suppressor-allow"
                    label="Don't suppress mentions"
                    group="global-mention-suppressor-mode"
                    checked={currentMode === "allow"}
                    action={() => setGuildOverride(guild.id, "allow")}
                />
            </Menu.MenuItem>
        </Menu.MenuGroup>,
    );
}

export default definePlugin({
    name: "GlobalMentionSuppressor",

    description:
        "Globally suppress @everyone, @here, and role mentions with per-server overrides.",

    tags: ["Notifications", "Servers", "Utility"],

    authors: [
        {
            name: "Haiqa Shahzad",
            id: 0n,
        },
    ],

    settings,

    dependencies: ["ContextMenuAPI"],

    contextMenus: {
        "guild-context"(children, { guild }) {
            if (!guild) return;

            addMenuItem(children, guild);
        },
    },

    async start() {
        await loadOverrides();
    },

    stop() {
        guildOverrides = {};
    },

    getEffectiveEveryone,
    getEffectiveRoles,
});