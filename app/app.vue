<template>
  <UApp>
    <div class="min-h-screen flex flex-col text-[var(--text-main)]">
      <!-- Accessible Live Status & Error Region -->
      <div
        id="mescal-live-announcer"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        class="sr-only"
      >
        {{ liveAnnouncement }}
      </div>

      <!-- Single-Row Clean & Focused Sticky Header -->
      <header class="sticky top-0 z-40 border-b border-[var(--border-card)] bg-[var(--bg-card)]/95 backdrop-blur-md shadow-xs">
        <div class="max-w-[1360px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 xl:gap-3">
          <!-- Brand + Engine Status Dot -->
          <div class="flex items-center gap-2 shrink-0">
            <img
              src="/logo.svg"
              alt="KristaTech Logo"
              class="w-7 h-7 sm:w-8 sm:h-8 rounded-xl shadow-xs shrink-0"
            />
            <div class="flex items-center gap-1.5">
              <span class="font-extrabold text-sm sm:text-base tracking-tight whitespace-nowrap">KristaTech</span>
              <span class="hidden xl:inline-flex text-[10px] font-bold px-2 py-0.5 rounded-lg bg-[#7695CD]/15 text-[#7695CD] border border-[#7695CD]/30 whitespace-nowrap">
                MESCAL Studio
              </span>
              <span
                class="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] pl-0.5"
                :title="statusData?.telemetry?.online ? `RPC #${statusData.telemetry.blocks}` : t('hybridEngineReady')"
              >
                <span
                  class="w-2 h-2 rounded-full"
                  :class="statusData?.telemetry?.online ? 'bg-emerald-400 animate-pulse' : 'bg-[#7695CD]'"
                />
              </span>
            </div>
          </div>

          <!-- Center: Clean Primary Navigation Pills -->
          <nav
            aria-label="Main workspace"
            class="flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-2xl border border-[var(--border-card)] order-3 lg:order-2 w-full lg:w-auto min-w-0 justify-center overflow-x-auto"
          >
            <button
              v-for="tab in visibleNavTabs"
              :key="tab.id"
              type="button"
              @click="activeTab = tab.id"
              :aria-current="activeTab === tab.id ? 'page' : undefined"
              class="px-2.5 xl:px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              :class="
                activeTab === tab.id
                  ? 'bg-[#7695CD] text-white shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              "
            >
              <UIcon :name="tab.icon" class="w-3.5 h-3.5 shrink-0" />
              <span>{{ tab.label }}</span>
            </button>
          </nav>

          <!-- Right Controls: Dev Mode Toggle, Network, Language, Help (?), Theme -->
          <div class="flex items-center gap-1.5 order-2 lg:order-3 shrink-0">
            <!-- Developer Mode Switch -->
            <button
              type="button"
              @click="toggleDevMode"
              :aria-pressed="isDevMode"
              class="h-8 px-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              :class="
                isDevMode
                  ? 'bg-[#F5897C]/20 border-[#F5897C] text-[#F5897C]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
              "
              :title="locale === 'tr' ? 'Teknik detayları (Hex, JSON, ASM, CLI) göster/gizle' : 'Show/hide technical details (Hex, JSON, ASM, CLI)'"
            >
              <UIcon name="i-lucide-code-2" class="w-3.5 h-3.5 shrink-0" />
              <span>Dev</span>
              <span
                class="w-2 h-2 rounded-full"
                :class="isDevMode ? 'bg-[#F5897C]' : 'bg-[var(--text-muted)]/40'"
              />
            </button>

            <!-- Compact Network Selector -->
            <div
              role="group"
              aria-label="Network selector"
              class="hidden sm:flex items-center bg-[var(--bg-elevated)] p-0.5 rounded-xl border border-[var(--border-card)] shrink-0"
            >
              <button
                v-for="net in (isDevMode
                  ? [
                      { id: 'testnet', label: 'Testnet' },
                      { id: 'mainnet', label: 'Mainnet' },
                      { id: 'regtest', label: 'Regtest' }
                    ]
                  : [
                      { id: 'testnet', label: 'Testnet' },
                      { id: 'mainnet', label: 'Mainnet' }
                    ])"
                :key="net.id"
                type="button"
                @click="selectNetwork(net.id as 'testnet' | 'mainnet' | 'regtest')"
                :aria-pressed="selectedNetwork === net.id"
                class="px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                :class="
                  selectedNetwork === net.id
                    ? 'bg-[#7695CD] text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                "
              >
                {{ net.label }}
              </button>
            </div>

            <!-- Language Dropdown -->
            <div class="relative" ref="langDropdownRef">
              <button
                type="button"
                @click.stop="isLangMenuOpen = !isLangMenuOpen"
                class="h-8 px-2.5 rounded-xl text-xs font-semibold border border-[var(--border-card)] bg-[var(--bg-elevated)] hover:border-[#7695CD] cursor-pointer flex items-center gap-1 transition-colors"
                aria-label="Select Language"
                :aria-expanded="isLangMenuOpen"
              >
                <span class="text-sm leading-none">{{ currentLanguage.flag }}</span>
                <span class="hidden md:inline" :lang="currentLanguage.code">{{ currentLanguage.code.toUpperCase() }}</span>
                <UIcon
                  name="i-lucide-chevron-down"
                  class="w-3 h-3 text-[var(--text-muted)] transition-transform duration-150"
                  :class="{ 'rotate-180': isLangMenuOpen }"
                />
              </button>

              <div
                v-if="isLangMenuOpen"
                class="absolute right-0 mt-1.5 w-48 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-card)] p-1.5 shadow-2xl z-50 max-h-80 overflow-y-auto custom-scroll"
              >
                <button
                  v-for="item in languages"
                  :key="item.code"
                  type="button"
                  @click="selectLanguage(item.code)"
                  class="flex items-center justify-between w-full px-3 py-2 text-left text-xs rounded-xl hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                  :class="
                    locale === item.code
                      ? 'bg-[#7695CD]/20 text-[#7695CD] font-bold'
                      : 'text-[var(--text-main)]'
                  "
                >
                  <span class="flex items-center gap-2">
                    <span class="text-sm leading-none">{{ item.flag }}</span>
                    <span :lang="item.code">{{ item.name }}</span>
                  </span>
                  <span class="text-[10px] uppercase font-mono opacity-60">{{ item.code }}</span>
                </button>
              </div>
            </div>

            <!-- Single Unified Help / How-To Button (?) -->
            <button
              type="button"
              @click="activeTab = activeTab === 'howto' ? 'builder' : 'howto'"
              :aria-pressed="activeTab === 'howto'"
              class="h-8 px-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0"
              :class="
                activeTab === 'howto'
                  ? 'bg-[#F5897C] text-[#0d1321] border-[#F5897C]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-card)] hover:text-[var(--text-main)] hover:border-[#F5897C]/50'
              "
              :title="locale === 'tr' ? 'Nasıl Kullanılır? (Rehber)' : 'How-To Guides & Help'"
            >
              <UIcon name="i-lucide-help-circle" class="w-4 h-4 shrink-0 text-[#F5897C]" :class="{ '!text-[#0d1321]': activeTab === 'howto' }" />
              <span class="hidden xl:inline">{{ locale === 'tr' ? 'Rehber' : 'Help' }}</span>
            </button>

            <!-- Theme Toggle -->
            <button
              type="button"
              @click="toggleTheme"
              class="h-8 w-8 rounded-xl border border-[var(--border-card)] bg-[var(--bg-elevated)] hover:border-[#7695CD] text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center shrink-0"
              :title="isDark ? 'Light Mode' : 'Dark Mode'"
              aria-label="Toggle color theme"
            >
              <svg
                v-if="isDark"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="w-4 h-4 text-[#F5897C]"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <svg
                v-else
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="w-4 h-4 text-[#5778b8]"
              >
                <path d="M12 3a6 6 0 0 0 9 9a9 9 0 1 1-9-9" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <!-- Toast Feedback Banner -->
      <div
        v-if="toastMessage"
        class="fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-2xl shadow-2xl border border-[#7695CD]/60 bg-[#131b2e]/95 backdrop-blur-md text-white flex items-center gap-2.5"
      >
        <UIcon name="i-lucide-check-circle-2" class="w-4 h-4 text-emerald-400 shrink-0" />
        <span class="text-xs font-medium">{{ toastMessage }}</span>
      </div>

      <!-- Native Modal Dialog for All 24 Templates Gallery -->
      <dialog
        ref="templateDialogRef"
        aria-labelledby="template-gallery-title"
        @click="onDialogBackdropClick"
        class="krista-dialog m-auto w-full max-w-4xl rounded-2xl bg-[var(--bg-card)] text-[var(--text-main)] border border-[var(--border-card)] p-0 shadow-2xl"
      >
        <div class="p-5 sm:p-6 space-y-4">
          <div class="flex items-start justify-between gap-4 border-b border-[var(--border-card)] pb-4">
            <div>
              <h2 id="template-gallery-title" class="text-base sm:text-lg font-extrabold">
                {{ locale === 'tr' ? 'Kontrat Şablonu Seçin' : 'Choose a Contract Template' }}
              </h2>
              <p class="text-xs text-[var(--text-muted)] mt-0.5">
                {{
                  locale === 'tr'
                    ? 'İhtiyacınıza uygun hazır şablonu seçin; tüm kurallar otomatik yüklenecektir.'
                    : 'Pick a ready-made template that fits your use case; all rules load automatically.'
                }}
              </p>
            </div>
            <button
              type="button"
              @click="closeTemplateDialog"
              aria-label="Close template gallery"
              class="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-card)] flex items-center justify-center hover:border-[#7695CD] cursor-pointer shrink-0"
            >
              <UIcon name="i-lucide-x" class="w-4 h-4" />
            </button>
          </div>

          <!-- Search + Category Pills -->
          <div class="flex flex-col sm:flex-row gap-2.5">
            <div class="relative flex-1">
              <UIcon
                name="i-lucide-search"
                class="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="template-search-input"
                v-model="templateSearchQuery"
                type="text"
                :placeholder="locale === 'tr' ? 'Şablon ara (örn: miras, kira, takas, kasa)...' : 'Search templates (e.g. swap, vault, escrow, rent)...'"
                aria-label="Search templates"
                class="mescal-input w-full rounded-xl pl-9 pr-8 py-2 text-xs"
              />
              <button
                v-if="templateSearchQuery"
                type="button"
                @click="templateSearchQuery = ''"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                aria-label="Clear search"
              >
                <UIcon name="i-lucide-x" class="w-3.5 h-3.5" />
              </button>
            </div>

            <select
              id="template-category-select"
              v-model="selectedCategory"
              aria-label="Filter by category"
              class="mescal-input rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer sm:w-56"
            >
              <option v-for="cat in categoryFilters" :key="cat.id" :value="cat.id">
                {{ localizeCategoryLabel(cat.id) }}
              </option>
            </select>
          </div>

          <!-- Spacious 2-Column Grid of Template Cards -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto custom-scroll pr-1">
            <button
              v-for="tpl in filteredTemplates"
              :key="tpl.id"
              type="button"
              @click="pickTemplateFromModal(tpl)"
              class="text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3"
              :class="
                selectedTemplateId === tpl.id
                  ? 'bg-[#7695CD]/15 border-[#7695CD] shadow-xs'
                  : 'bg-[var(--bg-elevated)]/60 border-[var(--border-card)] hover:border-[#7695CD]/60 hover:bg-[var(--bg-elevated)]'
              "
            >
              <div
                class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                :class="
                  selectedTemplateId === tpl.id
                    ? 'bg-[#7695CD] text-white'
                    : 'bg-[#7695CD]/15 text-[#7695CD]'
                "
              >
                <UIcon :name="tpl.icon" class="w-4 h-4" />
              </div>
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-xs sm:text-sm truncate">
                    {{ localizeTemplate(tpl).displayName }}
                  </span>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5897C]/15 text-[#F5897C] shrink-0">
                    {{ localizeTemplate(tpl).displayBadge }}
                  </span>
                </div>
                <p class="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                  {{ localizeTemplate(tpl).displayDesc }}
                </p>
              </div>
            </button>
          </div>
        </div>
      </dialog>

      <!-- Main Studio Workspace -->
      <main class="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        <!-- ==================== TAB 1: SPACIOUS 2-COLUMN BUILDER STUDIO ==================== -->
        <section v-if="activeTab === 'builder'" class="space-y-5">
          <!-- Top Template Selector Bar (Replaces the cramped Left Sidebar & Quick-Start Strip) -->
          <div class="krista-card p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div v-if="localizedCurrentTemplate" class="flex items-start sm:items-center gap-3.5 min-w-0">
              <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7695CD]/25 to-[#F5897C]/20 text-[#7695CD] flex items-center justify-center shrink-0 border border-[#7695CD]/30">
                <UIcon :name="localizedCurrentTemplate.icon" class="w-5 h-5" />
              </div>
              <div class="min-w-0 space-y-0.5">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-[10px] uppercase tracking-wider font-extrabold text-[#7695CD]">
                    {{ locale === 'tr' ? 'Seçili Şablon' : 'Active Template' }} • {{ localizedCurrentTemplate.displayCategory }}
                  </span>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5897C]/15 text-[#F5897C]">
                    {{ localizedCurrentTemplate.displayBadge }}
                  </span>
                </div>
                <h1 class="text-base sm:text-lg font-extrabold truncate">
                  {{ localizedCurrentTemplate.displayName }}
                </h1>
                <p class="text-xs text-[var(--text-muted)] line-clamp-1">
                  {{ localizedCurrentTemplate.displayDesc }}
                </p>
              </div>
            </div>

            <!-- Right: Popular Scenario Pills + Browse All 24 Templates Button -->
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <div class="hidden xl:flex items-center gap-1.5 mr-1">
                <button
                  v-for="preset in quickStartPresets"
                  :key="preset.id"
                  type="button"
                  @click="selectQuickPreset(preset.id)"
                  class="px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border"
                  :class="
                    selectedTemplateId === preset.id
                      ? 'bg-[#7695CD]/20 text-[#7695CD] border-[#7695CD]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-card)] hover:text-[var(--text-main)] hover:border-[#7695CD]/50'
                  "
                >
                  <span>{{ preset.emoji }}</span>
                  <span>{{ locale === 'tr' ? preset.labelTr : preset.labelEn }}</span>
                </button>
              </div>

              <button
                type="button"
                @click="openTemplateDialog"
                class="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#7695CD] hover:bg-[#5778b8] text-white shadow-xs transition-colors cursor-pointer flex items-center gap-2"
              >
                <UIcon name="i-lucide-layout-grid" class="w-4 h-4" />
                <span>{{ locale === 'tr' ? `Şablon Değiştir (${templates.length})` : `Change Template (${templates.length})` }}</span>
              </button>
            </div>
          </div>

          <!-- 2-Column Main Workspace: Left (1. Contract Settings) + Right (2. Ready Contract & Address) -->
          <div id="mescal-workspace-anchor" class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <!-- COLUMN 1 (Left, 7 cols): Step 1 - Contract Configuration -->
            <div class="lg:col-span-7 krista-card p-5 sm:p-6 space-y-5">
              <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-card)] pb-4">
                <div class="flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-xl bg-[#7695CD] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <h2 class="text-sm sm:text-base font-extrabold">
                      {{ locale === 'tr' ? 'Kontrat Ayarları' : 'Contract Settings' }}
                    </h2>
                    <p class="text-xs text-[var(--text-muted)]">
                      {{
                        locale === 'tr'
                          ? 'Kişileri, parolayı ve süreyi seçin; kontratınız anında hazırlanır.'
                          : 'Choose participants, secret passphrase, and unlock date.'
                      }}
                    </p>
                  </div>
                </div>

                <!-- Mode Switcher (Only shown in Developer Mode) -->
                <div
                  v-if="isDevMode"
                  class="flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-card)]"
                >
                  <button
                    type="button"
                    @click="builderMode = 'wizard'"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                    :class="builderMode === 'wizard' ? 'bg-[#7695CD] text-white shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
                  >
                    {{ t('modeWizard') }}
                  </button>
                  <button
                    type="button"
                    @click="builderMode = 'blocks'"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                    :class="builderMode === 'blocks' ? 'bg-[#7695CD] text-white shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
                  >
                    {{ t('modeBlocks') }}
                  </button>
                  <button
                    type="button"
                    @click="builderMode = 'code'"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                    :class="builderMode === 'code' ? 'bg-[#7695CD] text-white shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
                  >
                    JSON / YAML
                  </button>
                </div>
              </div>

              <!-- Collapsible Scenario Explanation -->
              <details v-if="localizedCurrentTemplate" class="krista-elevated px-4 py-2.5 text-xs group">
                <summary class="font-semibold text-[#7695CD] cursor-pointer select-none flex items-center justify-between">
                  <span class="flex items-center gap-2">
                    <UIcon name="i-lucide-info" class="w-4 h-4 shrink-0" />
                    <span>{{ locale === 'tr' ? 'Bu kontrat nasıl çalışır ve hangi sorunu çözer?' : 'How does this contract work and what problem does it solve?' }}</span>
                  </span>
                  <UIcon name="i-lucide-chevron-down" class="w-4 h-4 transition-transform group-open:rotate-180" />
                </summary>
                <div class="mt-2.5 pt-2.5 border-t border-[var(--border-card)] space-y-1.5 text-xs text-[var(--text-muted)] leading-relaxed">
                  <div>
                    <strong class="text-[#F5897C]">{{ t('lblProblem') }}:</strong>
                    {{ localizedCurrentTemplate.displayProblem }}
                  </div>
                  <div>
                    <strong class="text-emerald-400">{{ t('lblSolution') }}:</strong>
                    {{ localizedCurrentTemplate.displaySolution }}
                  </div>
                </div>
              </details>

              <!-- MODE 1: Clean Human-First Parameter Form -->
              <div v-if="(!isDevMode || builderMode === 'wizard') && currentTemplate" class="space-y-4">
                <div
                  v-for="(field, fIdx) in currentTemplate.parameters"
                  :key="field.key"
                  class="field-group p-4 space-y-2.5"
                >
                  <!-- Field Label Header (Label placed above control per Gestalt Proximity Rule) -->
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <label
                      :for="field.type === 'hash160' && !isFieldHexVisible(field.key) ? `secret-word-${field.key}` : `param-${field.key}`"
                      class="text-xs sm:text-sm font-bold flex items-center gap-2"
                    >
                      <span class="w-5 h-5 rounded-full bg-[#7695CD]/15 text-[#7695CD] text-[11px] font-extrabold flex items-center justify-center tabular-nums">
                        {{ fIdx + 1 }}
                      </span>
                      <span>{{ locale === 'tr' ? field.labelTr : field.labelEn }}</span>
                      <span
                        v-if="field.type === 'pubkey' && detectPersonaLabel(templateParamValues[field.key])"
                        class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      >
                        {{ detectPersonaLabel(templateParamValues[field.key]) }}
                      </span>
                    </label>

                    <!-- Toggle for Raw Hex / Advanced Input on Pubkey, Hash160, or Locktime -->
                    <button
                      v-if="!isDevMode && (field.type === 'pubkey' || field.type === 'hash160' || field.type === 'locktime')"
                      type="button"
                      @click="toggleFieldHex(field.key)"
                      :aria-expanded="isFieldHexVisible(field.key)"
                      class="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[#7695CD] cursor-pointer flex items-center gap-1 transition-colors"
                    >
                      <UIcon name="i-lucide-sliders-horizontal" class="w-3 h-3" />
                      <span>
                        {{
                          isFieldHexVisible(field.key)
                            ? locale === 'tr'
                              ? 'Basit Görünüme Dön'
                              : 'Simple View'
                            : locale === 'tr'
                              ? 'Özel Kod / Hex Gir'
                              : 'Custom Hex / Raw'
                        }}
                      </span>
                    </button>
                  </div>

                  <!-- CASE A: Public Key (Persona Picker Cards First, Raw Hex Hidden Unless Requested) -->
                  <template v-if="field.type === 'pubkey'">
                    <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      <button
                        v-for="persona in demoPersonas"
                        :key="persona.id"
                        type="button"
                        @click="applyPersonaPubkey(field.key, persona)"
                        :aria-pressed="templateParamValues[field.key] === persona.pubkey"
                        class="py-2 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5"
                        :class="
                          templateParamValues[field.key] === persona.pubkey
                            ? 'bg-[#7695CD] text-white border-[#7695CD] shadow-xs'
                            : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-card)] hover:border-[#7695CD] hover:text-[var(--text-main)]'
                        "
                      >
                        <span>{{ persona.emoji }}</span>
                        <span class="truncate">{{ locale === 'tr' ? persona.nameTr : persona.nameEn }}</span>
                      </button>

                      <button
                        type="button"
                        @click="fillRandomPubkey(field.key)"
                        class="py-2 px-2.5 rounded-xl text-xs font-semibold bg-[#7695CD]/15 text-[#7695CD] hover:bg-[#7695CD]/25 border border-[#7695CD]/30 cursor-pointer flex items-center justify-center gap-1 transition-colors"
                      >
                        <UIcon name="i-lucide-sparkles" class="w-3.5 h-3.5 shrink-0" />
                        <span class="truncate">{{ locale === 'tr' ? 'Yeni Cüzdan' : 'New Key' }}</span>
                      </button>
                    </div>

                    <!-- Raw 66-byte Public Key Hex (Shown only when requested or in Dev Mode) -->
                    <div v-if="isFieldHexVisible(field.key)" class="pt-1">
                      <input
                        :id="`param-${field.key}`"
                        v-model="templateParamValues[field.key]"
                        @input="onTemplateParamChange"
                        type="text"
                        required
                        pattern="[0-9a-fA-F]{66}|[0-9a-fA-F]{130}"
                        :aria-describedby="`help-${field.key}`"
                        class="mescal-input w-full rounded-xl px-3.5 py-2 text-xs font-mono"
                      />
                    </div>
                    <div
                      v-else
                      class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-card)]/60 border border-[var(--border-card)] text-[11px] text-[var(--text-muted)]"
                    >
                      <span class="leading-relaxed">
                        {{ locale === 'tr' ? field.helpTr : field.helpEn }}
                      </span>
                      <span class="font-mono text-[10px] opacity-75 shrink-0">
                        {{ String(templateParamValues[field.key] || '').slice(0, 10) }}…{{ String(templateParamValues[field.key] || '').slice(-6) }}
                      </span>
                    </div>
                  </template>

                  <!-- CASE B: Secret Preimage (HASH160) — Direct Secret Passphrase Input First! -->
                  <template v-else-if="field.type === 'hash160'">
                    <div v-if="!isFieldHexVisible(field.key)" class="space-y-1.5">
                      <div class="relative flex items-center">
                        <UIcon
                          name="i-lucide-key-round"
                          class="w-4 h-4 text-[#F5897C] absolute left-3.5 pointer-events-none"
                        />
                        <input
                          :id="`secret-word-${field.key}`"
                          v-model="inlineSecretText"
                          @input="applyInlineSecretToField(field.key, false)"
                          type="text"
                          :placeholder="locale === 'tr' ? 'Gizli parolanızı yazın (örn: KRISTA2026)' : 'Type secret passphrase (e.g. KRISTA2026)'"
                          :aria-describedby="`help-${field.key}`"
                          class="mescal-input w-full rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm font-semibold"
                        />
                      </div>
                      <p :id="`help-${field.key}`" class="text-[11px] text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2">
                        <span>
                          {{
                            locale === 'tr'
                              ? 'Parolanız otomatik olarak HASH160 ile şifrelenir. Harcama yaparken bu parolayı kullanacaksınız.'
                              : 'Automatically hashed via HASH160. Use this exact passphrase to unlock funds.'
                          }}
                        </span>
                        <span class="font-mono text-[10px] text-[#7695CD]">
                          HASH160: {{ String(templateParamValues[field.key] || '').slice(0, 12) }}…
                        </span>
                      </p>
                    </div>

                    <div v-else class="space-y-1.5">
                      <input
                        :id="`param-${field.key}`"
                        v-model="templateParamValues[field.key]"
                        @input="onTemplateParamChange"
                        type="text"
                        required
                        pattern="[0-9a-fA-F]{40}"
                        :aria-describedby="`help-${field.key}`"
                        class="mescal-input w-full rounded-xl px-3.5 py-2 text-xs font-mono"
                      />
                      <p :id="`help-${field.key}`" class="text-[11px] text-[var(--text-muted)]">
                        {{ locale === 'tr' ? field.helpTr : field.helpEn }}
                      </p>
                    </div>
                  </template>

                  <!-- CASE C: Lock-Time (Date/Duration First, Raw UNIX Number Hidden Unless Requested) -->
                  <template v-else-if="field.type === 'locktime'">
                    <div class="space-y-2">
                      <div class="flex flex-wrap items-center gap-2">
                        <!-- Quick Duration Buttons -->
                        <div class="flex flex-wrap items-center gap-1.5">
                          <button
                            v-for="preset in [
                              { secs: 3600, labelTr: '+1 Saat', labelEn: '+1 Hour' },
                              { secs: 86400, labelTr: '+1 Gün', labelEn: '+1 Day' },
                              { secs: 86400 * 7, labelTr: '+1 Hafta', labelEn: '+7 Days' },
                              { secs: 86400 * 30, labelTr: '+30 Gün', labelEn: '+30 Days' }
                            ]"
                            :key="preset.secs"
                            type="button"
                            @click="setLockTimeOffset(field.key, preset.secs)"
                            class="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-card)] border border-[var(--border-card)] hover:border-[#7695CD] text-[var(--text-main)] cursor-pointer transition-colors"
                          >
                            {{ locale === 'tr' ? preset.labelTr : preset.labelEn }}
                          </button>
                        </div>

                        <!-- Calendar Date-Time Picker -->
                        <input
                          v-if="Number(templateParamValues[field.key] || 0) >= 500000000"
                          :id="!isFieldHexVisible(field.key) ? `param-${field.key}` : undefined"
                          type="datetime-local"
                          :value="unixToDatetimeLocal(templateParamValues[field.key])"
                          @change="onDatetimePickerChange(field.key, $event)"
                          aria-label="Pick unlock date and time"
                          class="mescal-input flex-1 min-w-[200px] rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        />
                      </div>

                      <!-- Raw UNIX Timestamp or Block Height Input (Shown if Block Height or Dev Mode) -->
                      <div v-if="isFieldHexVisible(field.key) || Number(templateParamValues[field.key] || 0) < 500000000">
                        <input
                          :id="`param-${field.key}`"
                          v-model="templateParamValues[field.key]"
                          @input="onTemplateParamChange"
                          type="number"
                          min="0"
                          max="4294967295"
                          required
                          :aria-describedby="`help-${field.key}`"
                          class="mescal-input w-full rounded-xl px-3.5 py-2 text-xs font-mono"
                        />
                      </div>

                      <p :id="`help-${field.key}`" class="text-[11px] font-semibold text-[#7695CD] flex items-center gap-1.5">
                        <UIcon name="i-lucide-calendar-clock" class="w-3.5 h-3.5 shrink-0" />
                        <span>{{ formatLockTimePreview(templateParamValues[field.key]) }}</span>
                      </p>
                    </div>
                  </template>

                  <!-- CASE D: Standard Number / PubKeyHash / Other Inputs -->
                  <template v-else>
                    <input
                      :id="`param-${field.key}`"
                      v-model="templateParamValues[field.key]"
                      @input="onTemplateParamChange"
                      :type="field.type === 'number' ? 'number' : 'text'"
                      required
                      :aria-describedby="`help-${field.key}`"
                      class="mescal-input w-full rounded-xl px-3.5 py-2 text-xs font-mono"
                    />
                    <p :id="`help-${field.key}`" class="text-[11px] text-[var(--text-muted)]">
                      {{ locale === 'tr' ? field.helpTr : field.helpEn }}
                    </p>
                  </template>
                </div>
              </div>

              <!-- MODE 2: Visual Action Block Designer (Dev Mode) -->
              <div v-else-if="isDevMode && builderMode === 'blocks'" class="space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <select
                    v-model="newBlockRole"
                    aria-label="New MESCAL role"
                    class="mescal-input flex-1 text-xs rounded-xl px-3 py-2"
                  >
                    <option value="lock-time">lock-time (OP_CLTV)</option>
                    <option value="check-signature-verification">check-signature-verification (OP_CHECKSIG)</option>
                    <option value="equalverify-checksig">equalverify-checksig (P2PKH)</option>
                    <option value="hash160">hash160 (OP_HASH160 OP_EQUAL / OP_EQUALVERIFY)</option>
                    <option value="multi-signature">multi-signature (OP_CHECKMULTISIG)</option>
                    <option value="coin-lock-miner">coin-lock-miner (TX_ADAM_COINLOCK)</option>
                    <option value="pow-miner">pow-miner (TX_ADAM_POWLOCK)</option>
                    <option value="number">number (Push Int64)</option>
                    <option value="add">add (OP_ADD)</option>
                    <option value="sub">sub (OP_SUB)</option>
                    <option value="num-equal">num-equal (OP_NUMEQUAL)</option>
                    <option value="greater-than">greater-than (OP_GREATERTHAN)</option>
                  </select>
                  <button
                    type="button"
                    @click="appendVisualBlock"
                    class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#7695CD] text-white cursor-pointer shrink-0"
                  >
                    + {{ t('btnAddBlock') }}
                  </button>
                </div>

                <div class="space-y-1.5 max-h-[360px] overflow-y-auto custom-scroll pr-1">
                  <div
                    v-for="(act, idx) in visualActions"
                    :key="idx"
                    class="krista-elevated p-3 flex items-center justify-between gap-2"
                  >
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="w-5 h-5 rounded-full bg-[#7695CD]/20 text-[#7695CD] text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {{ idx + 1 }}
                      </span>
                      <div class="min-w-0">
                        <div class="text-xs font-bold font-mono text-[#F5897C]">
                          {{ act.type === 'condition' ? 'if-condition (OP_IF / OP_ELSE)' : act.role }}
                        </div>
                        <div class="text-[11px] font-mono text-[var(--text-muted)] truncate">
                          {{ JSON.stringify(act) }}
                        </div>
                      </div>
                    </div>
                    <div class="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        @click="moveVisualBlock(idx, -1)"
                        :disabled="idx === 0"
                        class="p-1 rounded hover:bg-[var(--bg-card)] disabled:opacity-30 cursor-pointer"
                      >
                        <UIcon name="i-lucide-arrow-up" class="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        @click="moveVisualBlock(idx, 1)"
                        :disabled="idx === visualActions.length - 1"
                        class="p-1 rounded hover:bg-[var(--bg-card)] disabled:opacity-30 cursor-pointer"
                      >
                        <UIcon name="i-lucide-arrow-down" class="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        @click="removeVisualBlock(idx)"
                        class="p-1 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <UIcon name="i-lucide-trash-2" class="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- MODE 3: Raw MESCAL JSON / YAML Editor (Dev Mode) -->
              <div v-else-if="isDevMode && builderMode === 'code'" class="space-y-2.5">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-1 bg-[var(--bg-elevated)] p-0.5 rounded-lg border border-[var(--border-card)]">
                    <button
                      type="button"
                      @click="switchCodeSyntax('json')"
                      class="text-xs font-bold px-2.5 py-1 rounded-md cursor-pointer"
                      :class="codeFormat === 'json' ? 'bg-[#7695CD] text-white' : 'text-[var(--text-muted)]'"
                    >
                      JSON
                    </button>
                    <button
                      type="button"
                      @click="switchCodeSyntax('yaml')"
                      class="text-xs font-bold px-2.5 py-1 rounded-md cursor-pointer"
                      :class="codeFormat === 'yaml' ? 'bg-[#7695CD] text-white' : 'text-[var(--text-muted)]'"
                    >
                      YAML
                    </button>
                  </div>
                  <button
                    type="button"
                    @click="compileEditorNow"
                    class="px-3 py-1 rounded-lg text-xs font-semibold bg-[#F5897C] text-[#0d1321] cursor-pointer"
                  >
                    {{ t('btnCompileNow') }}
                  </button>
                </div>

                <textarea
                  v-model="editorText"
                  @input="debouncedCompile"
                  rows="13"
                  spellcheck="false"
                  aria-label="MESCAL JSON or YAML source code"
                  :aria-invalid="!compileResult?.valid"
                  class="terminal-block w-full rounded-xl p-3 text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#7695CD]"
                />
              </div>

              <!-- Compact Error / Audit Status Footer -->
              <div
                v-if="compileResult && !compileResult.valid"
                role="alert"
                class="p-3.5 rounded-xl bg-red-500/10 border border-red-500/40 text-red-400 text-xs flex items-center gap-2"
              >
                <UIcon name="i-lucide-alert-triangle" class="w-4 h-4 shrink-0" />
                <span class="font-mono truncate">{{ compileResult.error }}</span>
              </div>

              <div v-else-if="compileResult?.valid && compileResult.warnings?.length" class="space-y-1.5">
                <div
                  v-for="(w, wIdx) in compileResult.warnings"
                  :key="wIdx"
                  class="px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2 border"
                  :class="
                    w.severity === 'critical'
                      ? 'bg-red-500/10 border-red-500/40 text-red-300'
                      : w.severity === 'warning'
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                        : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                  "
                >
                  <UIcon
                    :name="
                      w.severity === 'critical'
                        ? 'i-lucide-octagonal-alert'
                        : w.severity === 'warning'
                          ? 'i-lucide-alert-circle'
                          : 'i-lucide-shield-check'
                    "
                    class="w-4 h-4 shrink-0"
                  />
                  <span class="leading-relaxed">
                    {{
                      w.code === 'AUDIT_PASSED'
                        ? t('auditPassedMsg')
                        : locale === 'tr'
                          ? w.messageTr
                          : w.messageEn
                    }}
                  </span>
                </div>
              </div>
            </div>

            <!-- COLUMN 2 (Right, 5 cols, Sticky): Step 2 - Ready Contract Address & Spending Paths -->
            <div class="lg:col-span-5 lg:sticky lg:top-20 krista-card p-5 sm:p-6 space-y-5">
              <div class="flex items-center justify-between border-b border-[var(--border-card)] pb-4">
                <div class="flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-xl bg-emerald-500 text-[#0d1321] text-xs font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div>
                    <h2 class="text-sm sm:text-base font-extrabold">
                      {{ locale === 'tr' ? 'Hazır Kontrat & Adres' : 'Ready Contract & Address' }}
                    </h2>
                    <p class="text-xs text-[var(--text-muted)]">
                      {{
                        locale === 'tr'
                          ? 'KRISTA göndermek için adresi kopyalayın veya simüle edin.'
                          : 'Copy address to fund with KRISTA or simulate spending.'
                      }}
                    </p>
                  </div>
                </div>

                <div v-if="isDevMode && compileResult?.valid" class="flex items-center gap-1.5 text-[11px] font-mono tabular-nums">
                  <span class="px-2 py-0.5 rounded-lg bg-[#7695CD]/15 text-[#7695CD] font-semibold">
                    {{ compileResult.byteSize }} B
                  </span>
                  <span class="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-400 font-semibold">
                    {{ compileResult.opcodeCount }} OP
                  </span>
                </div>
              </div>

              <template v-if="compileResult?.valid">
                <!-- Legacy P2SH Notice when explicit target='legacy' or >520B Tapscript leaf limit -->
                <div
                  v-if="compileResult.taproot?.spendable === false"
                  class="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-300 flex items-start gap-2"
                >
                  <UIcon name="i-lucide-alert-triangle" class="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span class="leading-relaxed">
                    {{
                      locale === 'tr'
                        ? 'Kontrat açıkça "target": "legacy" belirttiği veya Tapscript yaprağı >520 bayt sınırını aştığı için Taproot (P2TR) ile harcanamaz. Fonlama ve harcama için aşağıdaki Legacy P2SH adresini kullanın (multi-signature <=520B betikleri v2.6.0.0’da OP_CHECKSIGADD ile otomatik Taproot uyumludur).'
                        : 'Under BIP-342 Tapscript rules (explicit target:"legacy" or >520B leaf limit), this contract is not Taproot-spendable. Fund and spend using Legacy P2SH below (<=520B multi-signature scripts automatically use Taproot OP_CHECKSIGADD in v2.6.0.0).'
                    }}
                  </span>
                </div>

                <!-- Prominent Primary Contract Address Card (P2TR when spendable, P2SH when BIP-342 restricted) -->
                <div class="krista-elevated p-4 space-y-3 border border-[#7695CD]/40">
                  <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0 flex-1 space-y-1.5">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-bold text-[#F5897C]">
                          {{
                            compileResult.taproot?.spendable === false
                              ? `Legacy P2SH ${t('contractAddress')}`
                              : `Taproot (P2TR) ${t('contractAddress')}`
                          }}
                        </span>
                        <button
                          type="button"
                          @click="showQrPreview = !showQrPreview"
                          class="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                        >
                          {{ showQrPreview ? (locale === 'tr' ? 'QR Gizle' : 'Hide QR') : (locale === 'tr' ? 'QR Göster' : 'Show QR') }}
                        </button>
                      </div>
                      <div class="font-mono text-xs sm:text-[13px] font-semibold break-all select-all leading-relaxed">
                        {{
                          compileResult.taproot?.spendable === false
                            ? compileResult.p2shAddress
                            : compileResult.taproot.address
                        }}
                      </div>
                    </div>

                    <img
                      v-if="showQrPreview"
                      :src="`/api/qr?text=${encodeURIComponent(
                        compileResult.taproot?.spendable === false
                          ? compileResult.p2shAddress
                          : compileResult.taproot.address
                      )}`"
                      alt="Contract Address QR"
                      class="w-16 h-16 rounded-xl border border-[var(--border-card)] bg-white p-1 shrink-0"
                    />
                  </div>

                  <div class="flex items-center gap-2">
                    <button
                      v-if="compileResult.taproot?.spendable !== false"
                      type="button"
                      @click="copyText(compileResult.taproot.address, 'Taproot Address')"
                      class="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-2"
                      :class="
                        copiedLabel === 'Taproot Address'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-[#7695CD] hover:bg-[#5778b8] text-white shadow-xs'
                      "
                    >
                      <UIcon :name="copiedLabel === 'Taproot Address' ? 'i-lucide-check' : 'i-lucide-copy'" class="w-4 h-4" />
                      <span>
                        {{
                          copiedLabel === 'Taproot Address'
                            ? locale === 'tr'
                              ? 'Adres Kopyalandı ✓'
                              : 'Address Copied ✓'
                            : locale === 'tr'
                              ? 'Taproot Adresini Kopyala'
                              : 'Copy Taproot Address'
                        }}
                      </span>
                    </button>

                    <button
                      v-else
                      type="button"
                      @click="copyText(compileResult.p2shAddress, 'P2SH Address')"
                      class="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-2"
                      :class="
                        copiedLabel === 'P2SH Address'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-[#7695CD] hover:bg-[#5778b8] text-white shadow-xs'
                      "
                    >
                      <UIcon :name="copiedLabel === 'P2SH Address' ? 'i-lucide-check' : 'i-lucide-copy'" class="w-4 h-4" />
                      <span>
                        {{
                          copiedLabel === 'P2SH Address'
                            ? locale === 'tr'
                              ? 'P2SH Kopyalandı ✓'
                              : 'P2SH Copied ✓'
                            : locale === 'tr'
                              ? 'P2SH Adresini Kopyala'
                              : 'Copy P2SH Address'
                        }}
                      </span>
                    </button>

                    <button
                      v-if="isDevMode && compileResult.taproot?.spendable !== false"
                      type="button"
                      @click="copyText(compileResult.p2shAddress, 'P2SH Address')"
                      class="py-2.5 px-3 rounded-xl text-xs font-semibold border border-[var(--border-card)] bg-[var(--bg-card)] hover:border-[#7695CD] cursor-pointer shrink-0"
                      :title="`Legacy P2SH: ${compileResult.p2shAddress}`"
                    >
                      {{ copiedLabel === 'P2SH Address' ? 'P2SH ✓' : locale === 'tr' ? 'P2SH Kopyala' : 'Copy P2SH' }}
                    </button>

                    <button
                      v-else-if="isDevMode"
                      type="button"
                      @click="copyText(compileResult.taproot.address, 'Taproot Address')"
                      class="py-2.5 px-3 rounded-xl text-xs font-semibold border border-[var(--border-card)] bg-[var(--bg-card)] hover:border-[#7695CD] cursor-pointer shrink-0"
                      :title="compileResult.taproot.unsupportedReason"
                    >
                      {{ copiedLabel === 'Taproot Address' ? 'P2TR ✓' : 'P2TR (Salt Commitment)' }}
                    </button>
                  </div>
                </div>

                <!-- Sub-Tabs: Only Shown in Developer Mode -->
                <div
                  v-if="isDevMode"
                  class="flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-card)]"
                >
                  <button
                    type="button"
                    @click="outputPanelTab = 'flow'"
                    class="flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer flex items-center justify-center gap-1 transition-colors"
                    :class="outputPanelTab === 'flow' ? 'bg-[#7695CD] text-white shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
                  >
                    <UIcon name="i-lucide-git-branch" class="w-3.5 h-3.5" />
                    <span>{{ locale === 'tr' ? 'Harcama Koşulları' : 'How to Spend' }} ({{ compileResult.summary?.branches?.length || 1 }})</span>
                  </button>
                  <button
                    type="button"
                    @click="outputPanelTab = 'bytecode'"
                    class="flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer flex items-center justify-center gap-1 transition-colors"
                    :class="outputPanelTab === 'bytecode' ? 'bg-[#7695CD] text-white shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
                  >
                    <span>ASM &amp; Hex</span>
                  </button>
                  <button
                    type="button"
                    @click="outputPanelTab = 'cli'"
                    class="flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer flex items-center justify-center gap-1 transition-colors"
                    :class="outputPanelTab === 'cli' ? 'bg-[#7695CD] text-white shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
                  >
                    <span>CLI</span>
                  </button>
                </div>

                <!-- Human-Friendly Execution Branches (Always visible when not in Dev Mode) -->
                <div v-if="!isDevMode || outputPanelTab === 'flow'" class="space-y-2.5">
                  <div class="flex items-center justify-between">
                    <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      {{ locale === 'tr' ? 'Harcama Koşulları (Nasıl Harcanır?)' : 'Spending Conditions (How to Spend)' }}
                    </h3>
                  </div>

                  <div
                    v-for="(br, bIdx) in compileResult.summary?.branches || []"
                    :key="bIdx"
                    class="krista-elevated p-3.5 space-y-2 border-l-4"
                    :class="bIdx === 0 ? 'border-l-[#7695CD]' : 'border-l-[#F5897C]'"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2 min-w-0">
                        <span
                          class="text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0"
                          :class="bIdx === 0 ? 'bg-[#7695CD]/20 text-[#7695CD]' : 'bg-[#F5897C]/20 text-[#F5897C]'"
                        >
                          {{ locale === 'tr' ? `Seçenek ${bIdx + 1}` : `Option ${bIdx + 1}` }}
                        </span>
                        <span class="text-xs font-bold truncate">
                          {{ formatFriendlyBranchTitle(br.pathLabel, bIdx) }}
                        </span>
                      </div>

                      <button
                        type="button"
                        @click="simulateCompiledBranch(bIdx)"
                        class="text-[11px] font-bold px-3 py-1 rounded-lg bg-[#7695CD]/15 hover:bg-[#7695CD] text-[#7695CD] hover:text-white cursor-pointer transition-colors shrink-0"
                      >
                        {{ locale === 'tr' ? 'Test Et →' : 'Simulate →' }}
                      </button>
                    </div>

                    <p class="text-xs text-[var(--text-muted)] leading-relaxed">
                      {{ describeBranchPlainly(br) }}
                    </p>
                  </div>
                </div>

                <!-- SUB-TAB 2: ASM & Hex (Dev Mode) -->
                <div v-else-if="isDevMode && outputPanelTab === 'bytecode'" class="space-y-2.5">
                  <div class="space-y-1">
                    <div class="flex items-center justify-between text-[11px]">
                      <span class="font-semibold">{{ t('lblAsmDisassembly') }}</span>
                      <button
                        type="button"
                        @click="copyText(compileResult.asm, 'ASM')"
                        class="text-[#7695CD] hover:underline cursor-pointer"
                      >
                        {{ copiedLabel === 'ASM' ? '✓' : t('btnCopy') }}
                      </button>
                    </div>
                    <pre class="terminal-block p-2.5 rounded-xl text-[11px] overflow-x-auto whitespace-pre-wrap break-all">{{ compileResult.asm }}</pre>
                  </div>

                  <div
                    v-if="compileResult.taproot?.spendable && compileResult.taproot?.leafScript && compileResult.taproot.leafScript !== compileResult.scriptHex"
                    class="space-y-1"
                  >
                    <div class="flex items-center justify-between text-[11px]">
                      <span class="font-semibold text-emerald-400">
                        {{ locale === 'tr' ? 'Tapscript Leaf ASM (OP_CHECKSIGADD • P2TR)' : 'Tapscript Leaf ASM (OP_CHECKSIGADD • P2TR)' }}
                      </span>
                      <button
                        type="button"
                        @click="copyText(compileResult.taprootAsm || compileResult.taproot.leafScript, 'Tapscript Leaf')"
                        class="text-[#7695CD] hover:underline cursor-pointer"
                      >
                        {{ copiedLabel === 'Tapscript Leaf' ? '✓' : t('btnCopy') }}
                      </button>
                    </div>
                    <pre class="terminal-block p-2.5 rounded-xl text-[11px] overflow-x-auto whitespace-pre-wrap break-all">{{ compileResult.taprootAsm }}</pre>
                    <pre class="terminal-block p-2 rounded-xl text-[10px] overflow-x-auto break-all text-emerald-300/90">{{ compileResult.taproot.leafScript }}</pre>
                  </div>

                  <div class="space-y-1">
                    <div class="flex items-center justify-between text-[11px]">
                      <span class="font-semibold">CScript Hex (compilemescal)</span>
                      <button
                        type="button"
                        @click="copyText(compileResult.scriptHex, 'CScript Hex')"
                        class="text-[#7695CD] hover:underline cursor-pointer"
                      >
                        {{ copiedLabel === 'CScript Hex' ? '✓' : t('btnCopy') }}
                      </button>
                    </div>
                    <pre class="terminal-block p-2.5 rounded-xl text-[11px] overflow-x-auto break-all">{{ compileResult.scriptHex }}</pre>
                  </div>
                </div>

                <!-- SUB-TAB 3: CLI Commands (Dev Mode) -->
                <div v-else-if="isDevMode && outputPanelTab === 'cli' && compileResult.cliCommands" class="space-y-2 max-h-[300px] overflow-y-auto custom-scroll pr-1">
                  <div
                    v-for="(cmd, cmdKey) in compileResult.cliCommands"
                    :key="cmdKey"
                    class="space-y-1"
                  >
                    <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span class="font-mono font-semibold text-[#F5897C]">{{ cmdKey }}</span>
                      <button
                        type="button"
                        @click="copyText(cmd, String(cmdKey))"
                        class="text-[#7695CD] hover:underline cursor-pointer"
                      >
                        {{ copiedLabel === String(cmdKey) ? '✓' : t('btnCopy') }}
                      </button>
                    </div>
                    <pre class="terminal-block p-2.5 rounded-xl text-[10px] overflow-x-auto break-all">{{ cmd }}</pre>
                  </div>
                </div>

                <!-- Clean Save & Track Section with Explicit Labels -->
                <div class="pt-4 border-t border-[var(--border-card)] space-y-3">
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div class="sm:col-span-2 space-y-1">
                      <label for="save-contract-title" class="text-[11px] font-bold text-[var(--text-muted)] block">
                        {{ locale === 'tr' ? 'Kontrat Adı (Notunuz)' : 'Contract Label' }}
                      </label>
                      <input
                        id="save-contract-title"
                        v-model="saveContractTitle"
                        type="text"
                        :placeholder="t('phContractTitle')"
                        class="mescal-input w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div class="space-y-1">
                      <label for="save-contract-amount" class="text-[11px] font-bold text-[var(--text-muted)] block">
                        {{ locale === 'tr' ? 'Tutar (KRISTA)' : 'Amount (KRISTA)' }}
                      </label>
                      <input
                        id="save-contract-amount"
                        v-model.number="saveContractAmount"
                        type="number"
                        min="1"
                        step="10"
                        class="mescal-input w-full rounded-xl px-3 py-2 text-xs font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    @click="saveCompiledContract(false)"
                    class="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-[#F5897C] hover:bg-[#eb6b5b] text-[#0d1321] cursor-pointer flex items-center justify-center gap-2 transition-colors shadow-xs"
                  >
                    <UIcon name="i-lucide-bookmark-plus" class="w-4 h-4" />
                    <span>{{ t('btnSaveRegistry') }}</span>
                  </button>
                </div>
              </template>
            </div>
          </div>
        </section>

        <!-- ==================== TAB 2: ON-CHAIN INSPECTOR & DECOMPILER ==================== -->
        <section v-else-if="activeTab === 'inspector'" class="space-y-4">
          <div class="krista-card p-5 space-y-3.5">
            <div>
              <h1 class="text-base sm:text-lg font-extrabold">{{ t('inspectorTitle') }}</h1>
              <p class="text-xs text-[var(--text-muted)]">{{ t('inspectorDesc') }}</p>
            </div>

            <form @submit.prevent="runInspection()" class="flex flex-col sm:flex-row gap-2">
              <input
                v-model="inspectQuery"
                type="text"
                required
                :placeholder="t('phInspectQuery')"
                aria-label="TXID, Contract Address, or CScript Hex"
                class="mescal-input flex-1 rounded-xl px-3.5 py-2.5 text-xs font-mono"
              />
              <button
                type="submit"
                :disabled="inspectLoading"
                class="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#7695CD] hover:bg-[#5778b8] text-white cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
              >
                <UIcon name="i-lucide-radar" class="w-4 h-4" />
                <span>{{ inspectLoading ? t('loading') : t('btnRunInspect') }}</span>
              </button>
            </form>

            <!-- Quick Pre-Seeded / Tracked Contract Chips -->
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-xs font-semibold text-[var(--text-muted)]">
                {{ t('quickSelectContract') }}:
              </span>
              <button
                v-for="c in trackedContracts"
                :key="c.id"
                type="button"
                @click="selectTrackedForInspect(c)"
                class="text-xs px-3 py-1 rounded-xl border cursor-pointer transition-colors"
                :class="
                  inspectQuery === c.id
                    ? 'bg-[#7695CD] border-[#7695CD] text-white font-semibold'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-card)] hover:border-[#7695CD]'
                "
              >
                {{ c.title }}
              </button>
            </div>
          </div>

          <div v-if="inspectResult && !inspectResult.found" class="krista-card p-4 border-red-500/40 text-red-400 text-xs">
            {{ inspectResult.error }}
          </div>

          <div v-if="inspectResult?.found && inspectResult.decompiled?.valid" class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div :class="isDevMode ? 'lg:col-span-7' : 'lg:col-span-12'" class="krista-card p-5 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-card)] pb-3.5">
                <div>
                  <span class="text-xs font-mono text-[#F5897C]">
                    {{ inspectResult.txid ? `TXID: ${inspectResult.txid.slice(0, 18)}...:${inspectResult.vout}` : inspectResult.source }}
                  </span>
                  <h2 class="text-base sm:text-lg font-extrabold">{{ inspectResult.title }}</h2>
                </div>

                <div class="flex items-center gap-2">
                  <span
                    class="px-3 py-1 rounded-full text-xs font-bold"
                    :class="
                      inspectResult.unspent
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-500/20 text-slate-400'
                    "
                  >
                    {{ inspectResult.unspent ? 'UTXO UNSPENT' : 'SPENT' }}
                  </span>
                  <span v-if="inspectResult.amountKrista" class="px-3 py-1 rounded-full text-xs font-bold bg-[#7695CD]/20 text-[#7695CD] tabular-nums">
                    {{ formatNumber(inspectResult.amountKrista) }} KRISTA
                  </span>
                </div>
              </div>

              <!-- Lock-Time Maturity Status -->
              <div
                v-if="inspectResult.lockStatus?.hasLock"
                class="krista-elevated p-4 space-y-2"
              >
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold flex items-center gap-1.5">
                    <UIcon name="i-lucide-timer" class="w-4 h-4 text-[#F5897C]" />
                    <span>{{ t('timeLockStatus') }}</span>
                  </span>
                  <span
                    class="text-xs font-bold px-2.5 py-0.5 rounded-full"
                    :class="
                      inspectResult.lockStatus.isMature
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-amber-500/20 text-amber-300'
                    "
                  >
                    {{ inspectResult.lockStatus.isMature ? t('lockMature') : t('lockPending') }}
                  </span>
                </div>
                <div
                  v-for="(ld, lIdx) in inspectResult.lockStatus.details"
                  :key="lIdx"
                  class="text-xs text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums"
                >
                  <span>{{ t('targetLabel') }}: <strong class="text-[var(--text-main)]">{{ ld.formattedTarget }}</strong></span>
                  <span v-if="!ld.isMature && ld.mode === 'timestamp'">
                    ~{{ ld.remainingDays }} {{ t('daysRemaining') }}
                  </span>
                  <span v-else-if="!ld.isMature && ld.mode === 'block'">
                    {{ ld.remainingBlocks }} {{ t('blocksRemaining') }}
                  </span>
                </div>
              </div>

              <!-- Execution Branches -->
              <div class="space-y-3">
                <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ t('lblExecutionBranches') }} ({{ inspectResult.decompiled.summary.branches.length }})
                </h3>

                <div
                  v-for="(br, bIdx) in inspectResult.decompiled.summary.branches"
                  :key="bIdx"
                  class="krista-elevated p-4 space-y-2 border-l-4 border-l-[#7695CD]"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs sm:text-sm font-bold text-[#F5897C]">
                      {{ formatFriendlyBranchTitle(br.pathLabel, bIdx) }}
                    </span>
                    <button
                      type="button"
                      @click="openUnlockWizardWithBranch(inspectResult, bIdx)"
                      class="text-xs font-bold px-3.5 py-1.5 rounded-xl bg-[#7695CD] hover:bg-[#5778b8] text-white cursor-pointer transition-colors"
                    >
                      {{ t('btnSpendThisBranch') }} →
                    </button>
                  </div>

                  <p class="text-xs text-[var(--text-muted)]">
                    {{ describeBranchPlainly(br) }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Right (5 cols, Only shown in Dev Mode): Decompiled MESCAL JSON / YAML -->
            <div v-if="isDevMode" class="lg:col-span-5 krista-card p-5 space-y-3">
              <div class="flex items-center justify-between border-b border-[var(--border-card)] pb-2.5">
                <div class="flex items-center gap-1 bg-[var(--bg-elevated)] p-0.5 rounded-xl border border-[var(--border-card)]">
                  <button
                    type="button"
                    @click="decompileViewFormat = 'json'"
                    class="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
                    :class="decompileViewFormat === 'json' ? 'bg-[#7695CD] text-white' : 'text-[var(--text-muted)]'"
                  >
                    MESCAL JSON
                  </button>
                  <button
                    type="button"
                    @click="decompileViewFormat = 'yaml'"
                    class="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
                    :class="decompileViewFormat === 'yaml' ? 'bg-[#7695CD] text-white' : 'text-[var(--text-muted)]'"
                  >
                    MESCAL YAML
                  </button>
                </div>

                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    @click="
                      copyText(
                        decompileViewFormat === 'json'
                          ? JSON.stringify(inspectResult.decompiled.contract, null, 2)
                          : inspectResult.decompiled.yaml,
                        'Decompiled MESCAL'
                      )
                    "
                    class="text-xs font-semibold text-[#7695CD] hover:underline cursor-pointer"
                  >
                    {{ copiedLabel === 'Decompiled MESCAL' ? '✓' : t('btnCopy') }}
                  </button>
                  <button
                    type="button"
                    @click="loadDecompiledIntoBuilder(inspectResult.decompiled.contract)"
                    class="text-xs font-semibold px-2.5 py-1 rounded-xl bg-[#F5897C]/15 text-[#F5897C] hover:bg-[#F5897C]/25 cursor-pointer"
                  >
                    {{ t('btnOpenInBuilder') }} →
                  </button>
                </div>
              </div>

              <pre
                v-if="decompileViewFormat === 'json'"
                class="terminal-block p-3 rounded-xl text-[11px] max-h-[380px] overflow-y-auto custom-scroll"
              >{{ JSON.stringify(inspectResult.decompiled.contract, null, 2) }}</pre>
              <pre
                v-else
                class="terminal-block p-3 rounded-xl text-[11px] max-h-[380px] overflow-y-auto custom-scroll"
              >{{ inspectResult.decompiled.yaml }}</pre>
            </div>
          </div>
        </section>

        <!-- ==================== TAB 3: EASY 1-CLICK UNLOCK & BROADCAST WIZARD ==================== -->
        <section v-else-if="activeTab === 'unlock'" class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-7 krista-card p-5 sm:p-6 space-y-5">
            <div class="border-b border-[var(--border-card)] pb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 class="text-base sm:text-lg font-extrabold">{{ t('unlockWizardTitle') }}</h1>
                <p class="text-xs text-[var(--text-muted)]">
                  {{
                    locale === 'tr'
                      ? 'Kontratı ve harcama seçeneğini belirleyin, alıcı adresini girip işlemi oluşturun.'
                      : 'Select your contract and spending option, enter the recipient address, and build the transaction.'
                  }}
                </p>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <label for="unlock-select-contract" class="text-xs font-bold block">
                  {{ t('selectTrackedContract') }}
                </label>
                <select
                  id="unlock-select-contract"
                  v-model="unlockForm.contractId"
                  @change="onSelectUnlockContract"
                  class="mescal-input w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                >
                  <option v-for="c in trackedContracts" :key="c.id" :value="c.id">
                    {{ c.title }} ({{ c.amountKrista }} KRISTA)
                  </option>
                </select>
              </div>

              <div class="space-y-1.5">
                <label for="unlock-dest-addr" class="text-xs font-bold block">
                  {{ t('lblDestinationAddress') }}
                </label>
                <input
                  id="unlock-dest-addr"
                  v-model="unlockForm.destinationAddress"
                  type="text"
                  required
                  placeholder="tk1p... / kt1p..."
                  class="mescal-input w-full rounded-xl px-3.5 py-2.5 text-xs font-mono"
                />
              </div>
            </div>

            <!-- 1-Click Branch Selector Cards -->
            <div v-if="activeUnlockBranches.length > 0" class="space-y-2">
              <span class="text-xs font-bold block">
                {{ locale === 'tr' ? 'Hangi Koşulla Harcamak İstiyorsunuz?' : 'Which Condition Are You Spending With?' }}
              </span>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  v-for="(br, bIdx) in activeUnlockBranches"
                  :key="bIdx"
                  type="button"
                  @click="selectUnlockBranchPreset(br, bIdx)"
                  :aria-pressed="selectedUnlockBranchIdx === bIdx"
                  class="text-left p-3.5 rounded-xl border cursor-pointer transition-all space-y-1"
                  :class="
                    selectedUnlockBranchIdx === bIdx
                      ? 'bg-[#7695CD]/15 border-[#7695CD] shadow-xs'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-card)] hover:border-[#7695CD]/60'
                  "
                >
                  <div class="text-xs font-bold text-[#7695CD]">
                    {{ locale === 'tr' ? `Seçenek ${bIdx + 1}: ` : `Option ${bIdx + 1}: ` }}{{ formatFriendlyBranchTitle(br.pathLabel, bIdx) }}
                  </div>
                  <div class="text-[11px] text-[var(--text-muted)] line-clamp-2">
                    {{ describeBranchPlainly(br) }}
                  </div>
                </button>
              </div>
            </div>

            <!-- Taproot Script-Path & WIF / Private Key Signing Card -->
            <div class="krista-elevated p-4 space-y-3 border border-[#7695CD]/30">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label class="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    v-model="unlockForm.appendTaprootScriptPath"
                    type="checkbox"
                    class="w-4 h-4 rounded accent-[#7695CD] cursor-pointer"
                  />
                  <span class="text-xs font-bold">
                    {{
                      locale === 'tr'
                        ? 'Taproot (P2TR) Script-Path Harcaması (leafScript + 33-bayt controlBlock ekle)'
                        : 'Taproot (P2TR) Script-Path Spend (append leafScript + 33-byte controlBlock)'
                    }}
                  </span>
                </label>
                <span class="badge-pill bg-[#7695CD]/15 text-[#7695CD] border border-[#7695CD]/30">
                  BIP-341 Script-Path
                </span>
              </div>

              <div class="space-y-1.5 pt-2 border-t border-[var(--border-card)]">
                <div class="flex flex-wrap items-center justify-between gap-1.5">
                  <label for="unlock-privkey-wif" class="text-xs font-bold flex items-center gap-1.5">
                    <UIcon name="i-lucide-key-round" class="w-3.5 h-3.5 text-[#F5897C]" />
                    <span>
                      {{
                        locale === 'tr'
                          ? 'WIF veya Özel Anahtar (Private Key Hex) ile SignatureHash İmzala'
                          : 'Sign Transaction SignatureHash with WIF or Private Key (Hex)'
                      }}
                    </span>
                  </label>
                  <div v-if="selectedNetwork !== 'mainnet'" class="flex flex-wrap items-center gap-1">
                    <button
                      v-for="persona in demoPersonas"
                      :key="persona.id"
                      type="button"
                      @click="applyUnlockPersonaKey(persona)"
                      class="px-2 py-0.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer"
                      :class="
                        unlockForm.privateKeyWif === persona.privkeyHex
                          ? 'bg-[#7695CD] text-white border-[#7695CD]'
                          : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-card)] hover:text-[var(--text-main)]'
                      "
                    >
                      {{ persona.emoji }} {{ locale === 'tr' ? persona.nameTr : persona.nameEn }}
                    </button>
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <input
                    id="unlock-privkey-wif"
                    v-model="unlockForm.privateKeyWif"
                    :type="showUnlockPrivkey ? 'text' : 'password'"
                    autocomplete="off"
                    spellcheck="false"
                    :placeholder="
                      locale === 'tr'
                        ? 'WIF (c... / L... / K...) veya 64 karakterlik Private Key Hex girin (tarayıcıda kalır)'
                        : 'Enter WIF (c... / L... / K...) or 64-char Private Key Hex (stays in browser)'
                    "
                    class="mescal-input flex-1 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                  <button
                    type="button"
                    @click="showUnlockPrivkey = !showUnlockPrivkey"
                    :aria-label="showUnlockPrivkey ? (locale === 'tr' ? 'Özel anahtarı gizle' : 'Hide private key') : (locale === 'tr' ? 'Özel anahtarı göster' : 'Show private key')"
                    class="px-2.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-card)] border border-[var(--border-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                  >
                    {{ showUnlockPrivkey ? (locale === 'tr' ? 'Gizle' : 'Hide') : (locale === 'tr' ? 'Göster' : 'Show') }}
                  </button>
                  <button
                    v-if="unlockForm.privateKeyWif"
                    type="button"
                    @click="unlockForm.privateKeyWif = ''"
                    class="px-2.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-card)] border border-[var(--border-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                  >
                    {{ locale === 'tr' ? 'Temizle' : 'Clear' }}
                  </button>
                </div>
                <p class="text-[11px] text-[var(--text-muted)]">
                  {{
                    locale === 'tr'
                      ? 'Özel anahtarınız sunucuya ASLA gönderilmez: tüm WIF / Hex çözme ve SignatureHash (Taproot BIP-341 TapSighash veya Legacy SIGHASH_ALL) imzalaması yalnızca tarayıcı belleğinizde yerel olarak yapılır.'
                      : 'Your private key is NEVER sent to the server: WIF/Hex decoding and SignatureHash signing (BIP-341 TapSighash for Taproot script-path, or Legacy SIGHASH_ALL for P2SH) run strictly locally inside your browser.'
                  }}
                </p>
              </div>
            </div>

            <!-- Collapsible / Dev-Mode Raw TXID & Stack Items -->
            <details :open="isDevMode" class="krista-elevated p-4 space-y-3 group">
              <summary class="text-xs font-bold cursor-pointer select-none flex items-center justify-between text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <span class="flex items-center gap-2">
                  <UIcon name="i-lucide-sliders-horizontal" class="w-4 h-4 text-[#7695CD]" />
                  <span>{{ locale === 'tr' ? 'Gelişmiş İşlem & Imza Detayları (TXID, Vout, UTXO, Stack)' : 'Advanced Transaction & Witness Stack Details' }}</span>
                </span>
                <UIcon name="i-lucide-chevron-down" class="w-4 h-4 transition-transform group-open:rotate-180" />
              </summary>

              <div class="pt-3 border-t border-[var(--border-card)] space-y-3">
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div class="col-span-2 space-y-1">
                    <label for="unlock-txid" class="text-xs font-bold">UTXO TXID</label>
                    <input
                      id="unlock-txid"
                      v-model="unlockForm.txid"
                      type="text"
                      class="mescal-input w-full rounded-xl px-3 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div class="space-y-1">
                    <label for="unlock-vout" class="text-xs font-bold">Vout</label>
                    <input
                      id="unlock-vout"
                      v-model.number="unlockForm.vout"
                      type="number"
                      min="0"
                      class="mescal-input w-full rounded-xl px-3 py-1.5 text-xs font-mono tabular-nums"
                    />
                  </div>
                  <div class="space-y-1">
                    <label for="unlock-locktime" class="text-xs font-bold">nLockTime (CLTV)</label>
                    <input
                      id="unlock-locktime"
                      v-model.number="unlockForm.lockTime"
                      type="number"
                      min="0"
                      max="4294967295"
                      class="mescal-input w-full rounded-xl px-3 py-1.5 text-xs font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div class="space-y-1">
                    <label for="unlock-input-sats" class="text-xs font-bold">
                      {{ locale === 'tr' ? 'UTXO Girdi (Satoshi)' : 'Input Amount (Sats)' }}
                    </label>
                    <input
                      id="unlock-input-sats"
                      v-model.number="unlockForm.inputAmountSats"
                      type="number"
                      min="0"
                      class="mescal-input w-full rounded-xl px-3 py-1.5 text-xs font-mono tabular-nums"
                    />
                  </div>
                  <div class="sm:col-span-2 space-y-1">
                    <label for="unlock-prev-spk" class="text-xs font-bold">
                      {{ locale === 'tr' ? 'Önceki scriptPubKey Hex (BIP-341 P2TR 5120...)' : 'Prev scriptPubKey Hex (BIP-341 P2TR 5120...)' }}
                    </label>
                    <input
                      id="unlock-prev-spk"
                      v-model="unlockForm.prevScriptPubKeyHex"
                      type="text"
                      placeholder="5120... (leafScript varsa otomatik türetilir)"
                      class="mescal-input w-full rounded-xl px-3 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>

                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold">{{ t('lblUnlockStackItems') }}</span>
                    <button
                      type="button"
                      @click="addUnlockStackItem"
                      class="px-2.5 py-1 rounded-xl text-xs font-semibold bg-[#7695CD]/15 text-[#7695CD] cursor-pointer"
                    >
                      + {{ t('btnAddStackItem') }}
                    </button>
                  </div>

                  <div
                    v-for="(item, sIdx) in unlockForm.stackItems"
                    :key="sIdx"
                    class="bg-[var(--bg-card)] p-2.5 rounded-xl border border-[var(--border-card)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                  >
                    <select
                      v-model="item.type"
                      aria-label="Stack item type"
                      class="mescal-input rounded-xl px-2.5 py-1.5 text-xs font-semibold"
                    >
                      <option value="signature">{{ t('stackOptSig') }}</option>
                      <option value="preimage_text">{{ t('stackOptPreimageText') }}</option>
                      <option value="preimage_hex">{{ t('stackOptPreimageHex') }}</option>
                      <option value="pubkey">{{ t('stackOptPubkey') }}</option>
                      <option value="branch_bool">{{ t('stackOptBranch') }}</option>
                      <option value="number">{{ t('stackOptNumber') }}</option>
                    </select>

                    <input
                      v-model="item.value"
                      type="text"
                      :placeholder="item.type === 'branch_bool' ? 'TRUE / FALSE' : t('phEnterValue')"
                      aria-label="Stack item value"
                      class="mescal-input flex-1 rounded-xl px-3 py-1.5 text-xs font-mono"
                    />

                    <button
                      type="button"
                      @click="unlockForm.stackItems.splice(sIdx, 1)"
                      class="p-1 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer self-end sm:self-center"
                    >
                      <UIcon name="i-lucide-x" class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </details>

            <div class="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                @click="buildUnlockTransaction(false)"
                class="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#7695CD] hover:bg-[#5778b8] text-white cursor-pointer flex items-center gap-2"
              >
                <UIcon name="i-lucide-hammer" class="w-4 h-4" />
                <span>{{ t('btnBuildUnlockScript') }}</span>
              </button>

              <button
                type="button"
                @click="buildUnlockTransaction(true)"
                class="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#F5897C] hover:bg-[#eb6b5b] text-[#0d1321] cursor-pointer flex items-center gap-2"
              >
                <UIcon name="i-lucide-send" class="w-4 h-4" />
                <span>{{ t('btnBroadcastRpc') }}</span>
              </button>
            </div>
          </div>

          <div class="lg:col-span-5 krista-card p-5 sm:p-6 space-y-4">
            <div class="flex items-center justify-between border-b border-[var(--border-card)] pb-3">
              <h2 class="text-sm sm:text-base font-extrabold">{{ t('unlockOutputTitle') }}</h2>
              <div class="flex items-center gap-1 bg-[var(--bg-elevated)] p-0.5 rounded-xl border border-[var(--border-card)]">
                <button
                  type="button"
                  @click="unlockOutputTab = 'script'"
                  class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                  :class="unlockOutputTab === 'script' ? 'bg-[#7695CD] text-white' : 'text-[var(--text-muted)]'"
                >
                  Witness / Hex
                </button>
                <button
                  type="button"
                  @click="unlockOutputTab = 'cli'"
                  class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                  :class="unlockOutputTab === 'cli' ? 'bg-[#7695CD] text-white' : 'text-[var(--text-muted)]'"
                >
                  CLI
                </button>
              </div>
            </div>

            <template v-if="unlockResult">
              <div v-if="unlockOutputTab === 'script'" class="space-y-3">
                <div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 space-y-1.5">
                  <div class="flex items-center gap-2 font-bold">
                    <UIcon name="i-lucide-check-circle-2" class="w-4 h-4 shrink-0" />
                    <span>{{ locale === 'tr' ? 'Harcama imzası ve tanık verisi (Witness) hazırlandı.' : 'Unlock witness & scriptSig ready.' }}</span>
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span
                      v-if="unlockResult.isSegWitWitness"
                      class="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40 font-semibold"
                    >
                      ✓ Native SegWit BIP-144 Witness TX (empty scriptSig)
                    </span>
                    <span
                      v-if="unlockResult.unlockData?.taprootScriptPathAppended"
                      class="px-2 py-0.5 rounded-lg bg-[#7695CD]/20 text-[#7695CD] border border-[#7695CD]/40 font-semibold"
                    >
                      ✓ Taproot Script-Path (leafScript + 33B controlBlock)
                    </span>
                    <span
                      v-if="unlockResult.signatureHex"
                      class="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold"
                    >
                      {{
                        unlockResult.sigVersion === 'SIGVERSION_TAPSCRIPT'
                          ? '✓ BIP-341 Tapscript İmzalandı'
                          : '✓ ECDSA SIGHASH_ALL İmzalandı'
                      }}
                    </span>
                  </div>
                </div>

                <div
                  v-if="unlockResult.signingError"
                  class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300"
                >
                  {{ unlockResult.signingError }}
                </div>

                <div class="space-y-1">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-semibold">scriptSig / Witness ASM</span>
                    <button
                      type="button"
                      @click="copyText(unlockResult.unlockData.scriptSigAsm, 'scriptSig ASM')"
                      class="text-[#7695CD] hover:underline cursor-pointer"
                    >
                      {{ copiedLabel === 'scriptSig ASM' ? '✓' : t('btnCopy') }}
                    </button>
                  </div>
                  <pre class="terminal-block p-3 rounded-xl text-[11px] overflow-x-auto whitespace-pre-wrap break-all">{{ unlockResult.unlockData.scriptSigAsm }}</pre>
                </div>

                <div class="space-y-1">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-semibold">scriptSig Raw Hex</span>
                    <button
                      type="button"
                      @click="copyText(unlockResult.unlockData.scriptSigHex, 'scriptSig Hex')"
                      class="text-[#7695CD] hover:underline cursor-pointer"
                    >
                      {{ copiedLabel === 'scriptSig Hex' ? '✓' : t('btnCopy') }}
                    </button>
                  </div>
                  <pre class="terminal-block p-3 rounded-xl text-[11px] overflow-x-auto break-all">{{ unlockResult.unlockData.scriptSigHex }}</pre>
                </div>

                <div v-if="unlockResult.sighashHex" class="space-y-1">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-semibold">
                      SignatureHash ({{ unlockResult.sigVersion === 'SIGVERSION_TAPSCRIPT' ? 'BIP-341 TapSighash' : 'SIGHASH_ALL' }})
                    </span>
                    <button
                      type="button"
                      @click="copyText(unlockResult.sighashHex, 'SignatureHash')"
                      class="text-[#7695CD] hover:underline cursor-pointer"
                    >
                      {{ copiedLabel === 'SignatureHash' ? '✓' : t('btnCopy') }}
                    </button>
                  </div>
                  <pre class="terminal-block p-2.5 rounded-xl text-[11px] overflow-x-auto break-all">{{ unlockResult.sighashHex }}</pre>
                </div>

                <div v-if="unlockResult.signedRawTxHex" class="space-y-2">
                  <div class="space-y-1">
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-semibold text-emerald-400">
                        {{ locale === 'tr' ? 'İmzalı Ham İşlem (Signed Raw TX Hex)' : 'Signed Raw Transaction Hex' }}
                      </span>
                      <button
                        type="button"
                        @click="copyText(unlockResult.signedRawTxHex, 'Signed Raw TX')"
                        class="text-[#7695CD] hover:underline cursor-pointer"
                      >
                        {{ copiedLabel === 'Signed Raw TX' ? '✓' : t('btnCopy') }}
                      </button>
                    </div>
                    <pre class="terminal-block p-3 rounded-xl text-[11px] overflow-x-auto break-all">{{ unlockResult.signedRawTxHex }}</pre>
                  </div>

                  <div
                    v-if="unlockResult.computedTxid"
                    class="grid grid-cols-1 gap-1.5 text-[10px] font-mono bg-[var(--bg-elevated)] p-2.5 rounded-xl border border-[var(--border-card)]"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-[var(--text-muted)]">TXID</span>
                      <span class="truncate select-all">{{ unlockResult.computedTxid }}</span>
                    </div>
                    <div
                      v-if="unlockResult.computedWtxid && unlockResult.computedWtxid !== unlockResult.computedTxid"
                      class="flex items-center justify-between gap-2 text-sky-300"
                    >
                      <span>WTXID</span>
                      <span class="truncate select-all">{{ unlockResult.computedWtxid }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div v-else class="space-y-2 max-h-[360px] overflow-y-auto custom-scroll pr-1">
                <div
                  v-for="(cmd, cmdKey) in unlockResult.cliCommands"
                  :key="cmdKey"
                  class="space-y-1"
                >
                  <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span class="font-mono font-semibold text-[#F5897C]">{{ cmdKey }}</span>
                    <button
                      type="button"
                      @click="copyText(cmd, String(cmdKey))"
                      class="text-[#7695CD] hover:underline cursor-pointer"
                    >
                      {{ copiedLabel === String(cmdKey) ? '✓' : t('btnCopy') }}
                    </button>
                  </div>
                  <pre class="terminal-block p-2.5 rounded-xl text-[10px] overflow-x-auto break-all">{{ cmd }}</pre>
                </div>
              </div>
            </template>
          </div>
        </section>

        <!-- ==================== TAB 4: CRYPTOGRAPHIC TOOLKIT & L-1 REFERENCE ==================== -->
        <section v-else-if="activeTab === 'toolkit'" class="space-y-4">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="krista-card p-5 space-y-3">
              <div class="flex items-center justify-between border-b border-[var(--border-card)] pb-2.5">
                <div>
                  <h2 class="text-sm font-extrabold">{{ t('keyGenTitle') }}</h2>
                  <p class="text-[11px] text-[var(--text-muted)]">{{ t('keyGenDesc') }}</p>
                </div>
                <button
                  type="button"
                  @click="generateNewKeypair"
                  class="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#7695CD] text-white cursor-pointer flex items-center gap-1.5"
                >
                  <UIcon name="i-lucide-refresh-cw" class="w-3.5 h-3.5" />
                  <span>{{ t('btnGenerateKeypair') }}</span>
                </button>
              </div>

              <div v-if="generatedKey" class="space-y-2 text-xs">
                <div
                  v-for="row in [
                    { label: 'KristaTech P2PKH Address', val: generatedKey.address },
                    { label: 'Compressed PubKey (33 Byte)', val: generatedKey.publicKeyCompressed },
                    { label: 'Taproot x-only Internal PubKey (32 Byte)', val: generatedKey.xOnlyPubkey },
                    { label: 'PubKeyHash160 (20 Byte)', val: generatedKey.pubkeyHash160 },
                    { label: 'Private Key (WIF)', val: generatedKey.wif }
                  ]"
                  :key="row.label"
                  class="krista-elevated p-2.5 space-y-0.5"
                >
                  <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span class="font-semibold">{{ row.label }}</span>
                    <button
                      type="button"
                      @click="copyText(row.val, row.label)"
                      class="text-[#7695CD] hover:underline cursor-pointer"
                    >
                      {{ copiedLabel === row.label ? '✓' : t('btnCopy') }}
                    </button>
                  </div>
                  <div class="font-mono text-[11px] break-all select-all">{{ row.val }}</div>
                </div>
              </div>
            </div>

            <div class="krista-card p-5 space-y-3">
              <div class="border-b border-[var(--border-card)] pb-2.5">
                <h2 class="text-sm font-extrabold">{{ t('hashCalcTitle') }}</h2>
                <p class="text-[11px] text-[var(--text-muted)]">{{ t('hashCalcDesc') }}</p>
              </div>

              <div class="flex gap-2">
                <input
                  v-model="hashInputText"
                  @input="calculateHashes"
                  type="text"
                  placeholder="KRISTA2026"
                  aria-label="Preimage input for HASH160 calculation"
                  class="mescal-input flex-1 rounded-xl px-3 py-1.5 text-xs font-mono"
                />
                <button
                  type="button"
                  @click="calculateHashes"
                  class="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#F5897C] text-[#0d1321] cursor-pointer"
                >
                  HASH160
                </button>
              </div>

              <div v-if="hashOutput" class="space-y-2 text-xs">
                <div class="krista-elevated p-2.5 space-y-0.5">
                  <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span class="font-semibold text-[#F5897C]">HASH160 (RIPEMD160(SHA256))</span>
                    <button
                      type="button"
                      @click="copyText(hashOutput.hash160, 'HASH160')"
                      class="text-[#7695CD] hover:underline cursor-pointer"
                    >
                      {{ copiedLabel === 'HASH160' ? '✓' : t('btnCopy') }}
                    </button>
                  </div>
                  <div class="font-mono text-[11px] break-all select-all">{{ hashOutput.hash160 }}</div>
                </div>

                <div class="krista-elevated p-2.5 space-y-0.5">
                  <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span class="font-semibold">Preimage Hex ({{ hashOutput.byteLength }} Bytes)</span>
                    <button
                      type="button"
                      @click="copyText(hashOutput.inputHex, 'Preimage Hex')"
                      class="text-[#7695CD] hover:underline cursor-pointer"
                    >
                      {{ copiedLabel === 'Preimage Hex' ? '✓' : t('btnCopy') }}
                    </button>
                  </div>
                  <div class="font-mono text-[11px] break-all select-all">{{ hashOutput.inputHex }}</div>
                </div>

                <div class="krista-elevated p-2.5 space-y-0.5">
                  <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span class="font-semibold">SHA-256</span>
                    <button
                      type="button"
                      @click="copyText(hashOutput.sha256, 'SHA-256')"
                      class="text-[#7695CD] hover:underline cursor-pointer"
                    >
                      {{ copiedLabel === 'SHA-256' ? '✓' : t('btnCopy') }}
                    </button>
                  </div>
                  <div class="font-mono text-[11px] break-all select-all">{{ hashOutput.sha256 }}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Compact MESCAL v2 L-1 Opcode Reference Table -->
          <div class="krista-card p-5 space-y-3">
            <h2 class="text-sm font-extrabold">
              MESCAL v2 L-1 — {{ t('opcodeTableTitle') }}
            </h2>
            <div class="overflow-x-auto custom-scroll">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="border-b border-[var(--border-card)] text-[var(--text-muted)]">
                    <th scope="col" class="py-2 px-2.5">{{ t('thRole') }}</th>
                    <th scope="col" class="py-2 px-2.5">{{ t('thParams') }}</th>
                    <th scope="col" class="py-2 px-2.5">{{ t('thCscript') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[var(--border-card)] font-mono text-[11px]">
                  <tr v-for="op in opcodeDocs" :key="op.role">
                    <td class="py-2 px-2.5 font-bold text-[#F5897C]">{{ op.role }}</td>
                    <td class="py-2 px-2.5 text-[var(--text-muted)]">{{ op.params }}</td>
                    <td class="py-2 px-2.5 text-[#7695CD]">{{ op.cscript }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- KristaTech Core v2.6.0.0 (Protocol 71013) Consensus & Hardening Reference -->
          <div class="krista-card p-5 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-card)] pb-2.5">
              <h2 class="text-sm font-extrabold">
                {{
                  locale === 'tr'
                    ? 'KristaTech Core v2.6.0.0 (Protokol 71013) L-1 Konsensüs & Ekonomi Referansı'
                    : 'KristaTech Core v2.6.0.0 (Protocol 71013) L-1 Consensus & Tokenomics Reference'
                }}
              </h2>
              <span class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-[#7695CD]/15 text-[#7695CD]">
                Proto 71013 • CTV + P2A + BIP-352
              </span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div class="krista-elevated p-3 space-y-1">
                <div class="font-bold text-[#F5897C]">
                  {{ locale === 'tr' ? 'KTIP-0016 3-Katman & Yükseklik Geçitleri' : 'KTIP-0016 3-Tier & Height-Gated Resilience' }}
                </div>
                <p class="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  {{
                    locale === 'tr'
                      ? 'Masternode’lar (4.200 KRISTA; KTDIP3) ADAM dışında LLMQ (4/5–11/15) ve Koord. görevi görür. 10 koltuk ADAM: 5 Coin-Lock (250 KRISTA) + 5 Free Entry (0 KRISTA; eşik 5→3). Geçitler: #6500 Zero-Coin Owner Auth, #12165 ADAM Acil Canlılık, #16600 LLMQ Dönem İçi Devir & Yasaklı MN Dışlama (Testnet/Regtest #1).'
                      : 'Masternodes (4,200 KRISTA; KTDIP3) handle LLMQ (4/5–11/15) & Coordinator duties outside ADAM. 10-seat ADAM: 5 Coin-Lock (250 KRISTA) + 5 Free Entry (0 KRISTA; quorum 5→3). Gates: #6500 Zero-Coin Owner Auth, #12165 ADAM Emergency Liveness, #16600 LLMQ Mid-Epoch Turnover & Banned MN Exclusion (Testnet/Regtest #1).'
                  }}
                </p>
              </div>

              <div class="krista-elevated p-3 space-y-1">
                <div class="font-bold text-[#7695CD]">
                  {{ locale === 'tr' ? 'Model D 45/35/20, KTIP-0015 & Hazine RPC' : 'Model D 45/35/20, KTIP-0015 & Treasury RPC' }}
                </div>
                <p class="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  {{
                    locale === 'tr'
                      ? '210M tavan, 17 KRISTA (-%2,15/90g), %93 net + %7 Hazine (LLMQ Yönetişim RPC’leri). Model D: %10 Pasif MN / %35 İmzacı LLMQ (M<25 kademeli geçiş, lag-1 "KTLQ") / %35+ ADAM / %20 Üretici (%17 Staker PoL + %3 Koord.). KTIP-0015 rewarddb (4,20 oto-ödeme, 90g "KTBRN") & KTDIP3 v3 çoklu ödeme paylaşımı.'
                      : '210M cap, 17 KRISTA (-2.15%/90d), 93% net + 7% Treasury (LLMQ Governance RPCs). Model D: 10% Passive MN / 35% Signer LLMQ (M<25 ramp-in, lag-1 "KTLQ") / 35%+ ADAM / 20% Producer (17% Staker PoL + 3% Coord). KTIP-0015 rewarddb (4.20 auto-flush, 90d "KTBRN") & KTDIP3 v3 multi-payee splits.'
                  }}
                </p>
              </div>

              <div class="krista-elevated p-3 space-y-1">
                <div class="font-bold text-emerald-400">
                  {{ locale === 'tr' ? 'Madenci Kayıtları, CLTV & PoS Best-Kernel' : 'Miner Registration, CLTV & PoS Best-Kernel' }}
                </div>
                <p class="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  {{
                    locale === 'tr'
                      ? '33B sıkıştırılmış PK (02/03), minimal negatif-olmayan <500M blok CLTV (Coin-Lock +2880..+5760, 100-blk), opsiyonel V4 BLS (<48B> <96B> OP_2DROP). Free Entry: 15–19b Mainnet / 12–16b Testnet / 8–12b Regtest, 20-blk Challenge, 240-blk kira, tavan 150. v2.4+: PoS Best-Kernel UTXO seçimi & Birleşik Koord. İhalesi.'
                      : '33B compressed PK (02/03), strict minimal non-negative <500M block CLTV (Coin-Lock +2880..+5760, 100-conf), optional V4 BLS (<48B> <96B> OP_2DROP). Free Entry: 15–19b Mainnet / 12–16b Testnet / 8–12b Regtest, 20-blk challenge, 240-blk lease, cap 150. v2.4+: PoS Best-Kernel UTXO selection & Unified Coordinator Auction.'
                  }}
                </p>
              </div>

              <div class="krista-elevated p-3 space-y-1">
                <div class="font-bold text-[#F5897C]">
                  {{ locale === 'tr' ? 'SegWit, P2TR, P2A & BIP-352 Silent Payments' : 'SegWit, P2TR, P2A & BIP-352 Silent Payments' }}
                </div>
                <p class="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  {{
                    locale === 'tr'
                      ? 'Tam SegWit (kt1q / tk1q), P2TR (kt1p / tk1p, BIP-350 0x2bc830a3), Pay-to-Anchor P2A (OP_1 0x4e73, TRUC v3 / 1P1C paket aktarımı / BIP-125 RBF), BIP-352 Silent Payments (ktsp1 / tksp1 / ktrtsp1), BIP-339 WTXIDRELAY & BIP-155 ADDRv2 (Tor v3 / I2P / CJDNS).'
                      : 'Full SegWit (kt1q / tk1q), P2TR (kt1p / tk1p, BIP-350 0x2bc830a3), Pay-to-Anchor P2A (OP_1 0x4e73, TRUC v3 / 1P1C package relay / BIP-125 RBF), BIP-352 Silent Payments (ktsp1 / tksp1 / ktrtsp1), BIP-339 WTXIDRELAY & BIP-155 ADDRv2 (Tor v3 / I2P / CJDNS).'
                  }}
                </p>
              </div>

              <div class="krista-elevated p-3 space-y-1">
                <div class="font-bold text-[#7695CD]">
                  {{ locale === 'tr' ? 'MESCAL Tapscript, CTV (0xb3) & KTIP-0013' : 'MESCAL Tapscript, CTV (0xb3) & KTIP-0013' }}
                </div>
                <p class="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  {{
                    locale === 'tr'
                      ? 'OP_CHECKSIGADD (0xba), <=520B yaprak, <=2048 adım, MAX_MESCAL_EC_PUBKEY_CHECKS = 64 DoS sınırı, çıplak politika 1.650 B / 15 sigop. BIP-119 OP_CHECKTEMPLATEVERIFY (0xb3) + KTIP-0013 Paylaşımlı MN (BIP-327 MuSig2, BIP-371/373 PSBT, P2P shmnoffer / shmnjoin / shmnocancel). Zorunlu NULLDUMMY & CTV.'
                      : 'OP_CHECKSIGADD (0xba), <=520B leaf, <=2048 steps, MAX_MESCAL_EC_PUBKEY_CHECKS = 64 DoS cap, bare policy 1,650 B / 15 sigops. BIP-119 OP_CHECKTEMPLATEVERIFY (0xb3) + KTIP-0013 Shared MNs (BIP-327 MuSig2, BIP-371/373 PSBT, P2P shmnoffer / shmnjoin / shmnocancel). Mandatory NULLDUMMY & CTV.'
                  }}
                </p>
              </div>

              <div class="krista-elevated p-3 space-y-1">
                <div class="font-bold text-amber-400">
                  {{ locale === 'tr' ? 'Core Modernizasyonu, OP_RETURN & Bağlantılar' : 'Core Modernization, OP_RETURN & Links' }}
                </div>
                <p class="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  {{
                    locale === 'tr'
                      ? 'SQLite3 cüzdan, BIP-380..390 Descriptors, HWI, BIP-322, AssumeUTXO, -prune, BIP-330 Erlay, OpenSSL-siz CSPRNG. MAX_OP_RETURN_RELAY = 83 B (ProTx <=640 B). Portal & Explorer:'
                      : 'SQLite3 wallet, BIP-380..390 Descriptors, HWI, BIP-322, AssumeUTXO, -prune, BIP-330 Erlay, OpenSSL-free CSPRNG. MAX_OP_RETURN_RELAY = 83 B (ProTx <=640 B). Portal & Explorer:'
                  }}
                  <a
                    href="https://krista.kristalteknoloji.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-[#7695CD] hover:underline font-mono"
                  >
                    krista.kristalteknoloji.com
                  </a>
                  <span> • </span>
                  <a
                    href="https://explorer.kristalteknoloji.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-emerald-400 hover:underline font-mono"
                  >
                    explorer.kristalteknoloji.com
                  </a>
                </p>
              </div>
            </div>

            <!-- Network Upgrade Gates (getblockchaininfo upgrades) -->
            <div
              v-if="statusData?.telemetry?.upgrades?.length"
              class="pt-2 border-t border-[var(--border-card)] space-y-2"
            >
              <div class="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                {{
                  locale === 'tr'
                    ? 'Ağ Yükseltme Geçitleri (getblockchaininfo upgrades)'
                    : 'Network Upgrade Gates (getblockchaininfo upgrades)'
                }}
              </div>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="ug in statusData.telemetry.upgrades"
                  :key="ug.name"
                  :title="ug.info"
                  class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-semibold border"
                  :class="
                    ug.status === 'active'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  "
                >
                  {{ ug.name }} #{{ ug.activationHeight }} ({{ ug.status }})
                </span>
              </div>
            </div>
          </div>
        </section>

        <!-- ==================== TAB 5: COMPREHENSIVE HOW-TO GUIDES & USE-CASE RECIPES ==================== -->
        <section v-else-if="activeTab === 'howto'" class="space-y-5">
          <div class="krista-card p-5 space-y-4">
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div class="space-y-1">
                <div class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F5897C]">
                  <UIcon name="i-lucide-book-open" class="w-4 h-4" />
                  <span>{{ locale === 'tr' ? 'Kullanım Rehberi & Dokümantasyon' : 'Step-by-Step How-To Guides' }}</span>
                </div>
                <h1 class="text-lg sm:text-xl font-extrabold">
                  {{
                    locale === 'tr'
                      ? 'KristaTech MESCAL Studio — Nasıl Kullanılır?'
                      : 'KristaTech MESCAL Studio — How It Works'
                  }}
                </h1>
              </div>

              <div class="flex flex-wrap items-center gap-1.5 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-card)] shrink-0">
                <button
                  type="button"
                  @click="howtoSubTab = 'services'"
                  class="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
                  :class="howtoSubTab === 'services' ? 'bg-[#7695CD] text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
                >
                  <UIcon name="i-lucide-layers" class="w-3.5 h-3.5" />
                  <span>{{ locale === 'tr' ? 'Hizmet Rehberleri (8)' : 'Service Guides (8)' }}</span>
                </button>
                <button
                  type="button"
                  @click="howtoSubTab = 'recipes'"
                  class="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
                  :class="howtoSubTab === 'recipes' ? 'bg-[#7695CD] text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
                >
                  <UIcon name="i-lucide-sparkles" class="w-3.5 h-3.5" />
                  <span>{{ locale === 'tr' ? 'Pratik Tarifler (3)' : 'Practical Recipes (3)' }}</span>
                </button>
                <button
                  type="button"
                  @click="howtoSubTab = 'catalog'"
                  class="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
                  :class="howtoSubTab === 'catalog' ? 'bg-[#7695CD] text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
                >
                  <UIcon name="i-lucide-layout-grid" class="w-3.5 h-3.5" />
                  <span>{{ locale === 'tr' ? 'Tüm Şablonlar' : 'All Templates' }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- SUB-SECTION 1: 8 Interactive Step-by-Step Service How-To Guides -->
          <div v-if="howtoSubTab === 'services'" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div class="lg:col-span-4 krista-card p-3.5 space-y-2 lg:sticky lg:top-20">
              <button
                v-for="guide in serviceGuides"
                :key="guide.id"
                type="button"
                @click="selectedGuideId = guide.id"
                class="w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3"
                :class="
                  selectedGuideId === guide.id
                    ? 'bg-[#7695CD]/15 border-[#7695CD] shadow-xs'
                    : 'bg-[var(--bg-elevated)]/40 border-transparent hover:border-[var(--border-card)] hover:bg-[var(--bg-elevated)]'
                "
              >
                <div
                  class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                  :class="selectedGuideId === guide.id ? 'bg-[#7695CD] text-white' : 'bg-[#7695CD]/15 text-[#7695CD]'"
                >
                  <UIcon :name="guide.icon" class="w-4 h-4" />
                </div>
                <div class="min-w-0 flex-1 space-y-1">
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F5897C]/15 text-[#F5897C] inline-block">
                    {{ locale === 'tr' ? guide.badgeTr : guide.badgeEn }}
                  </span>
                  <div class="font-bold text-xs leading-snug">
                    {{ locale === 'tr' ? guide.titleTr : guide.titleEn }}
                  </div>
                </div>
              </button>
            </div>

            <div v-if="activeServiceGuide" class="lg:col-span-8 krista-card p-5 space-y-5">
              <div class="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-card)] pb-4">
                <div class="space-y-1.5 max-w-2xl">
                  <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F5897C]/15 text-[#F5897C]">
                    {{ locale === 'tr' ? activeServiceGuide.badgeTr : activeServiceGuide.badgeEn }}
                  </span>
                  <h2 class="text-base sm:text-lg font-extrabold">
                    {{ locale === 'tr' ? activeServiceGuide.titleTr : activeServiceGuide.titleEn }}
                  </h2>
                  <p class="text-xs sm:text-sm text-[var(--text-muted)]">
                    {{ locale === 'tr' ? activeServiceGuide.summaryTr : activeServiceGuide.summaryEn }}
                  </p>
                </div>

                <button
                  type="button"
                  @click="launchGuideAction(activeServiceGuide)"
                  class="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-[#7695CD] hover:bg-[#5778b8] text-white cursor-pointer flex items-center gap-2 shrink-0 shadow-sm transition-colors"
                >
                  <UIcon name="i-lucide-play" class="w-4 h-4" />
                  <span>{{ locale === 'tr' ? activeServiceGuide.actionLabelTr : activeServiceGuide.actionLabelEn }} →</span>
                </button>
              </div>

              <div class="space-y-3">
                <div
                  v-for="st in activeServiceGuide.steps"
                  :key="st.stepNumber"
                  class="krista-elevated p-4 space-y-2 border-l-4 border-l-[#7695CD]"
                >
                  <div class="flex items-center gap-2.5">
                    <span class="w-6 h-6 rounded-full bg-[#7695CD] text-white text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                      {{ st.stepNumber }}
                    </span>
                    <h3 class="text-xs sm:text-sm font-bold">
                      {{ locale === 'tr' ? st.titleTr : st.titleEn }}
                    </h3>
                  </div>

                  <p class="text-xs text-[var(--text-muted)] leading-relaxed pl-8">
                    {{ locale === 'tr' ? st.descTr : st.descEn }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- SUB-SECTION 2: Practical End-to-End Scenario Recipes -->
          <div v-else-if="howtoSubTab === 'recipes'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div
              v-for="recipe in practicalRecipes"
              :key="recipe.id"
              class="krista-card p-5 flex flex-col justify-between space-y-4"
            >
              <div class="space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-2xl">{{ recipe.emoji }}</span>
                  <button
                    type="button"
                    @click="loadTemplateFromHowTo(recipe.templateId)"
                    class="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#7695CD] text-white cursor-pointer hover:bg-[#5778b8] transition-colors"
                  >
                    {{ locale === 'tr' ? 'Bu Senaryoyu Yükle →' : 'Load Scenario →' }}
                  </button>
                </div>

                <h2 class="text-base font-extrabold">
                  {{ locale === 'tr' ? recipe.titleTr : recipe.titleEn }}
                </h2>
                <p class="text-xs text-[var(--text-muted)] leading-relaxed">
                  {{ locale === 'tr' ? recipe.scenarioTr : recipe.scenarioEn }}
                </p>

                <div class="krista-elevated p-3.5 space-y-2">
                  <div class="text-xs font-bold text-[#7695CD]">
                    🛠️ {{ locale === 'tr' ? '1. Nasıl Kurulur?' : '1. How to Set Up' }}
                  </div>
                  <ol class="list-decimal list-inside space-y-1 text-xs text-[var(--text-muted)]">
                    <li
                      v-for="(sStep, sIdx) in locale === 'tr' ? recipe.setupStepsTr : recipe.setupStepsEn"
                      :key="sIdx"
                    >
                      {{ sStep }}
                    </li>
                  </ol>
                </div>

                <div class="krista-elevated p-3.5 space-y-2 border-l-3 border-l-[#F5897C]">
                  <div class="text-xs font-bold text-[#F5897C]">
                    🔓 {{ locale === 'tr' ? '2. Nasıl Harcanır?' : '2. How to Spend' }}
                  </div>
                  <ul class="space-y-1.5 text-xs text-[var(--text-muted)]">
                    <li
                      v-for="(spStep, spIdx) in locale === 'tr' ? recipe.spendStepsTr : recipe.spendStepsEn"
                      :key="spIdx"
                    >
                      • {{ spStep }}
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <!-- SUB-SECTION 3: Template Dictionary -->
          <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div
              v-for="tpl in templates"
              :key="tpl.id"
              class="krista-card p-4 flex flex-col justify-between space-y-3"
            >
              <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <div class="w-8 h-8 rounded-lg bg-[#7695CD]/15 text-[#7695CD] flex items-center justify-center shrink-0">
                      <UIcon :name="tpl.icon" class="w-4 h-4" />
                    </div>
                    <div>
                      <span class="text-[10px] font-bold uppercase text-[#7695CD]">
                        {{ localizeTemplate(tpl).displayCategory }}
                      </span>
                      <h3 class="text-xs sm:text-sm font-extrabold">
                        {{ localizeTemplate(tpl).displayName }}
                      </h3>
                    </div>
                  </div>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5897C]/15 text-[#F5897C] shrink-0">
                    {{ localizeTemplate(tpl).displayBadge }}
                  </span>
                </div>

                <div class="krista-elevated p-2.5 space-y-1 text-[11px]">
                  <div>
                    <strong class="text-[#F5897C]">{{ t('lblProblem') }}:</strong>
                    <span class="text-[var(--text-muted)]"> {{ localizeTemplate(tpl).displayProblem }}</span>
                  </div>
                  <div>
                    <strong class="text-emerald-400">{{ t('lblSolution') }}:</strong>
                    <span class="text-[var(--text-muted)]"> {{ localizeTemplate(tpl).displaySolution }}</span>
                  </div>
                </div>
              </div>

              <div class="pt-2 border-t border-[var(--border-card)] flex items-center justify-end">
                <button
                  type="button"
                  @click="loadTemplateFromHowTo(tpl.id)"
                  class="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#7695CD]/15 text-[#7695CD] hover:bg-[#7695CD] hover:text-white cursor-pointer transition-colors"
                >
                  {{ locale === 'tr' ? 'Şablonu Kullan →' : 'Use Template →' }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <!-- Slim Footer -->
      <footer class="border-t border-[var(--border-card)] bg-[var(--bg-card)]/60 py-3 px-4 sm:px-6 mt-6">
        <div class="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <div>
            <strong>KristaTech Coin</strong> • MESCAL v2 L-1 Smart Contract Studio ({{ currentLanguage.flag }} {{ currentLanguage.name }})
          </div>
          <div class="flex flex-wrap items-center gap-3 font-mono">
            <span>BIP-341 Taproot • L-1 On-Chain Security</span>
            <a href="https://krista.kristalteknoloji.com" target="_blank" rel="noopener noreferrer" class="hover:text-[#7695CD] transition-colors">Website</a>
            <a href="https://explorer.kristalteknoloji.com" target="_blank" rel="noopener noreferrer" class="hover:text-[#7695CD] transition-colors">Explorer</a>
            <a href="https://wallet.kristalteknoloji.com" target="_blank" rel="noopener noreferrer" class="hover:text-[#7695CD] transition-colors">Wallet</a>
            <a href="https://treasury.kristalteknoloji.com" target="_blank" rel="noopener noreferrer" class="hover:text-[#7695CD] transition-colors">Treasury</a>
            <a href="https://github.com/bedri/KristaTech-KRISTA" target="_blank" rel="noopener noreferrer" class="hover:text-[#F5897C] transition-colors">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  </UApp>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useI18n, type LocaleCode } from '~/composables/useI18n'
import { generateClientKeypair, signSighashLocally } from '~/utils/clientCrypto'
import {
  SERVICE_HOWTO_GUIDES,
  PRACTICAL_RECIPES,
  type ServiceHowToGuide
} from '~/composables/useHowToGuides'

type TabId = 'builder' | 'inspector' | 'unlock' | 'toolkit' | 'howto'

const {
  locale,
  languages,
  currentLanguage,
  setLocale,
  t,
  localizeCategoryLabel,
  localizeTemplate
} = useI18n()

const colorMode = useColorMode()
const isDark = ref(true)
const isDevMode = ref(false)
const activeTab = ref<TabId>('builder')
const selectedNetwork = ref<'testnet' | 'mainnet' | 'regtest'>('mainnet')
const showUnlockPrivkey = ref(false)
const liveAnnouncement = ref('')
const toastMessage = ref('')
const isLangMenuOpen = ref(false)
const langDropdownRef = ref<HTMLElement | null>(null)
const templateDialogRef = ref<HTMLDialogElement | null>(null)
const showQrPreview = ref(true)
const howtoSubTab = ref<'services' | 'recipes' | 'catalog'>('services')
const selectedGuideId = ref('guide-nocode-wizard')
const expandedHexFields = ref<Record<string, boolean>>({})

const serviceGuides = SERVICE_HOWTO_GUIDES
const practicalRecipes = PRACTICAL_RECIPES

const activeServiceGuide = computed(
  () => serviceGuides.find(g => g.id === selectedGuideId.value) || serviceGuides[0]
)

useHead({
  htmlAttrs: {
    lang: computed(() => locale.value)
  },
  title: computed(() => t('pageTitle'))
})

const visibleNavTabs = computed(() => {
  const tr = locale.value === 'tr'
  const base: Array<{ id: TabId; label: string; icon: string }> = [
    { id: 'builder', label: tr ? 'Kontrat Oluştur' : 'Create Contract', icon: 'i-lucide-blocks' },
    { id: 'inspector', label: tr ? 'Kontrat Sorgula' : 'Inspect Contract', icon: 'i-lucide-search-code' },
    { id: 'unlock', label: tr ? 'Harca / Kilidi Aç' : 'Spend / Unlock', icon: 'i-lucide-key-round' }
  ]
  if (isDevMode.value || activeTab.value === 'toolkit') {
    base.push({ id: 'toolkit', label: tr ? 'Kripto Araçları' : 'Crypto Toolkit', icon: 'i-lucide-wrench' })
  }
  return base
})

function toggleDevMode() {
  isDevMode.value = !isDevMode.value
  if (!isDevMode.value) {
    builderMode.value = 'wizard'
    outputPanelTab.value = 'flow'
    if (activeTab.value === 'toolkit') {
      activeTab.value = 'builder'
    }
    if (selectedNetwork.value === 'regtest') {
      selectNetwork('testnet')
    }
  }
}

function isFieldHexVisible(fieldKey: string): boolean {
  return isDevMode.value || Boolean(expandedHexFields.value[fieldKey])
}

function toggleFieldHex(fieldKey: string) {
  expandedHexFields.value[fieldKey] = !expandedHexFields.value[fieldKey]
}

function openTemplateDialog() {
  templateDialogRef.value?.showModal()
}

function closeTemplateDialog() {
  templateDialogRef.value?.close()
}

function onDialogBackdropClick(e: MouseEvent) {
  if (e.target === templateDialogRef.value) {
    closeTemplateDialog()
  }
}

async function pickTemplateFromModal(tpl: any) {
  await selectTemplate(tpl, false)
  closeTemplateDialog()
}

const quickStartPresets = [
  { id: 'htlc-atomic-swap', emoji: '⚡', labelTr: 'Atomik Takas', labelEn: 'Atomic Swap' },
  { id: 'board-multisig', emoji: '🏛️', labelTr: 'Ortak Kasa', labelEn: 'Shared Vault' },
  { id: 'dead-mans-switch', emoji: '⏳', labelTr: 'Dijital Miras', labelEn: 'Inheritance' },
  { id: 'real-estate-escrow', emoji: '🏠', labelTr: 'Ticari Escrow', labelEn: 'Escrow' }
]

const demoPersonas = [
  {
    id: 'alice',
    emoji: '👤',
    nameTr: 'Alice',
    nameEn: 'Alice',
    pubkey: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
    privkeyHex: '0000000000000000000000000000000000000000000000000000000000000001'
  },
  {
    id: 'bob',
    emoji: '👤',
    nameTr: 'Bob',
    nameEn: 'Bob',
    pubkey: '02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5',
    privkeyHex: '0000000000000000000000000000000000000000000000000000000000000002'
  },
  {
    id: 'arbiter',
    emoji: '⚖️',
    nameTr: 'Hakem',
    nameEn: 'Arbiter',
    pubkey: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
    privkeyHex: '0000000000000000000000000000000000000000000000000000000000000003'
  },
  {
    id: 'dave',
    emoji: '🛡️',
    nameTr: 'Dave',
    nameEn: 'Dave',
    pubkey: '03dff1d77f2a671c5f36183726db2341be58feae1da2deced843240f7b502ba659',
    privkeyHex: '0000000000000000000000000000000000000000000000000000000000000006'
  },
  {
    id: 'erin',
    emoji: '🔑',
    nameTr: 'Erin',
    nameEn: 'Erin',
    pubkey: '02352bbf4a4cdd12564f93fa332ce333301d9ad40271f8107181340aef25be59d5',
    privkeyHex: '0000000000000000000000000000000000000000000000000000000000000009'
  }
]

const categoryFilters = [
  { id: 'all', icon: 'i-lucide-layout-grid' },
  { id: 'security', icon: 'i-lucide-shield-alert' },
  { id: 'defi', icon: 'i-lucide-landmark' },
  { id: 'commerce', icon: 'i-lucide-building-2' },
  { id: 'dao', icon: 'i-lucide-scale' },
  { id: 'gaming', icon: 'i-lucide-trophy' },
  { id: 'iot', icon: 'i-lucide-zap' },
  { id: 'mining', icon: 'i-lucide-pickaxe' }
]

const opcodeDocs = [
  { role: 'lock-time', params: 'inputs[Lock-Until] / time (uint32; <500M blok, >=500M unix)', cscript: '<time> OP_CHECKLOCKTIMEVERIFY OP_DROP' },
  { role: 'check-signature-verification', params: 'verify: false/true, pubkey (32B x-only [tapscript] veya 33/65B secp256k1)', cscript: '<pubkey> OP_CHECKSIG (verify:false) | OP_CHECKSIGVERIFY' },
  { role: 'equalverify-checksig', params: 'inputs[PubkeyHash] / pubkey-hash (20B)', cscript: 'OP_DUP OP_HASH160 <hash> OP_EQUALVERIFY OP_CHECKSIG' },
  { role: 'multi-signature', params: 'm, n, pubkeys[] (1<=m<=n<=20) — Tapscript (P2TR) & Legacy P2SH', cscript: 'Tapscript: <pk0> OP_CHECKSIG (<pki> OP_CHECKSIGADD)* <m> OP_NUMEQUAL  |  Legacy: <m> <pks> <n> OP_CHECKMULTISIG' },
  { role: 'hash160', params: 'mode: htlc-equal | hash-equalverify | cpp-push-hash160 (<=520B), inputs[Hash160]', cscript: 'OP_HASH160 <hash> OP_EQUAL  |  OP_HASH160 <hash> OP_EQUALVERIFY  |  <val(<=520B)> OP_HASH160' },
  { role: 'if-condition', params: 'expressions[] (zorunlu; stack-input/karşılaştırma, iç içe condition yasak), true[], false[]', cscript: '[expr OP_BOOLAND] OP_IF <true> [OP_ELSE <false>] OP_ENDIF' },
  { role: 'stack-input', params: 'yalnızca if-condition.expressions[] içinde; 0 bayt üretir (witness TRUE/FALSE tüketir)', cscript: '(0 B — yığından OP_IF koşul öğesi tüketir)' },
  { role: 'coin-lock-miner', params: '33B compressed PK (02/03), <500M blk, 20B PKH + opsiyonel V4 BLS (48B/96B)', cscript: '[<BLS_PK(48B)> <BLS_PoP(96B)> OP_2DROP] <MinerPK(33B)> OP_DROP <LockBlk> OP_CLTV OP_DROP P2PKH' },
  { role: 'pow-miner', params: 'even-hex Nonce (1..520B), 32B Challenge (<=20 blk), 33B PK, <500M blk, 20B PKH + V4 BLS', cscript: '[<48B> <96B> OP_2DROP] <Nonce> <Challenge(32B)> <PK(33B)> 3xOP_DROP <LockBlk> OP_CLTV OP_DROP P2PKH' },
  { role: 'number / add / sub', params: 'inputs[value] / value (4B CScriptNum: -2147483647..2147483647)', cscript: '<value> / OP_ADD / OP_SUB / OP_NUMEQUAL / OP_GREATERTHAN' },
  { role: 'Tapscript, CTV & P2A (v2.6)', params: 'target: "legacy" | "tapscript", <=520B leaf, <=1650B / 15 sigops bare, EC pubkey cap 64, BIP-352 (ktsp1)', cscript: 'OP_CHECKTEMPLATEVERIFY (0xb3) | OP_CHECKSIGADD (0xba) | OP_CODESEPARATOR (0xab) | P2A (OP_1 0x4e73) | kt1q / kt1p' }
]

function detectPersonaLabel(val: any): string {
  if (!val || typeof val !== 'string') return ''
  const found = demoPersonas.find(p => p.pubkey.toLowerCase() === val.toLowerCase())
  if (found) {
    return `${found.emoji} ${locale.value === 'tr' ? found.nameTr : found.nameEn}`
  }
  return ''
}

function applyPersonaPubkey(fieldKey: string, persona: { nameTr: string; nameEn: string; pubkey: string }) {
  templateParamValues.value[fieldKey] = persona.pubkey
  compileFromTemplateParams()
  announce(`${locale.value === 'tr' ? persona.nameTr : persona.nameEn} seçildi`)
}

function formatFriendlyBranchTitle(pathLabel: string, idx: number): string {
  if (!pathLabel) return locale.value === 'tr' ? `Harcama Yolu #${idx + 1}` : `Spend Path #${idx + 1}`
  if (pathLabel === 'MAIN') {
    return locale.value === 'tr' ? 'Doğrudan Harcama' : 'Direct Spend'
  }
  if (pathLabel.includes('IF (TRUE)')) {
    return locale.value === 'tr' ? 'Normal Harcama Koşulu' : 'Primary Spend Condition'
  }
  if (pathLabel.includes('ELSE (FALSE)')) {
    return locale.value === 'tr' ? 'Yedek / İade Koşulu' : 'Fallback / Refund Condition'
  }
  return pathLabel
}

function formatShortLockTime(lockTime: number): string {
  if (!lockTime) return ''
  if (lockTime < 500_000_000) {
    return `Blok #${lockTime.toLocaleString()}`
  }
  return new Date(lockTime * 1000).toISOString().slice(0, 10)
}

function describeBranchPlainly(br: any): string {
  const parts: string[] = []
  if (locale.value === 'tr') {
    if (br.requiresPreimageHash160) {
      parts.push(`"${lastSecretPreimage.value}" gizli parolasını bilmek`)
    }
    if (br.requiresLockTime) {
      parts.push(`${formatShortLockTime(br.requiresLockTime)} tarihini beklemek`)
    }
    if (br.requiresSignatures > 0) {
      parts.push(`${br.totalSigners} cüzdandan ${br.requiresSignatures} geçerli imza sunmak`)
    }
    return parts.length > 0 ? `Gerekenler: ${parts.join(' + ')}.` : 'Standart kontrat yürütme dalı.'
  } else {
    if (br.requiresPreimageHash160) {
      parts.push(`know secret passphrase "${lastSecretPreimage.value}"`)
    }
    if (br.requiresLockTime) {
      parts.push(`wait until ${formatShortLockTime(br.requiresLockTime)}`)
    }
    if (br.requiresSignatures > 0) {
      parts.push(`provide ${br.requiresSignatures} of ${br.totalSigners} signature(s)`)
    }
    return parts.length > 0 ? `Requires: ${parts.join(' + ')}.` : 'Standard execution path.'
  }
}

async function launchGuideAction(guide: ServiceHowToGuide) {
  if (guide.targetTemplateId) {
    const tpl = templates.value.find(t => t.id === guide.targetTemplateId)
    if (tpl) {
      await selectTemplate(tpl, false)
    }
  }
  if (guide.targetBuilderMode) {
    if (guide.targetBuilderMode !== 'wizard') {
      isDevMode.value = true
    }
    builderMode.value = guide.targetBuilderMode
  }
  if (guide.targetTab === 'toolkit') {
    isDevMode.value = true
  }
  activeTab.value = guide.targetTab
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

async function loadTemplateFromHowTo(templateId: string) {
  const tpl = templates.value.find(t => t.id === templateId)
  if (tpl) {
    selectedCategory.value = 'all'
    templateSearchQuery.value = ''
    builderMode.value = 'wizard'
    await selectTemplate(tpl, false)
    activeTab.value = 'builder'
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }
}

function selectNetwork(net: 'testnet' | 'mainnet' | 'regtest') {
  selectedNetwork.value = net
  if (net === 'mainnet') {
    unlockForm.value.privateKeyWif = ''
  }
  refreshAll()
}

function selectLanguage(code: LocaleCode) {
  setLocale(code)
  isLangMenuOpen.value = false
  if (currentTemplate.value) {
    saveContractTitle.value = localizeTemplate(currentTemplate.value).displayName
  }
}

function handleOutsideClick(e: MouseEvent) {
  if (langDropdownRef.value && !langDropdownRef.value.contains(e.target as Node)) {
    isLangMenuOpen.value = false
  }
}

function announce(msg: string) {
  liveAnnouncement.value = msg
  toastMessage.value = msg
  setTimeout(() => {
    if (toastMessage.value === msg) toastMessage.value = ''
  }, 3200)
}

function formatNumber(n: number): string {
  return Number(n || 0).toLocaleString(locale.value)
}

// Fetch initial data
const { data: statusData, refresh: refreshStatus } = await useFetch('/api/status', {
  query: computed(() => ({ network: selectedNetwork.value }))
})

const { data: templatesRes } = await useFetch('/api/templates')
const templates = computed<any[]>(() => templatesRes.value?.templates || [])

const { data: contractsRes, refresh: refreshContracts } = await useFetch('/api/contracts', {
  query: computed(() => ({ network: selectedNetwork.value }))
})
const trackedContracts = computed<any[]>(() => contractsRes.value?.contracts || [])

// Builder & Panel States
const selectedCategory = ref('all')
const templateSearchQuery = ref('')
const outputPanelTab = ref<'flow' | 'bytecode' | 'cli'>('flow')
const decompileViewFormat = ref<'json' | 'yaml'>('json')
const unlockOutputTab = ref<'script' | 'cli'>('script')
const selectedUnlockBranchIdx = ref(0)
const inlineSecretText = ref('KRISTA2026')
const lastSecretPreimage = ref('KRISTA2026')
const copiedLabel = ref('')

const selectedTemplateId = ref('htlc-atomic-swap')
const builderMode = ref<'wizard' | 'blocks' | 'code'>('wizard')
const codeFormat = ref<'json' | 'yaml'>('json')
const templateParamValues = ref<Record<string, any>>({})
const editorText = ref('')
const compileResult = ref<any>(null)
const newBlockRole = ref('lock-time')
const saveContractTitle = ref('')
const saveContractAmount = ref(1000)

const filteredTemplates = computed(() => {
  const q = templateSearchQuery.value.trim().toLowerCase()
  return templates.value.filter(tpl => {
    if (selectedCategory.value !== 'all' && tpl.category !== selectedCategory.value) {
      return false
    }
    if (!q) return true
    const loc = localizeTemplate(tpl)
    return (
      loc.displayName?.toLowerCase().includes(q) ||
      loc.displayDesc?.toLowerCase().includes(q) ||
      loc.displayBadge?.toLowerCase().includes(q) ||
      tpl.cscriptPattern?.toLowerCase().includes(q) ||
      tpl.id?.toLowerCase().includes(q)
    )
  })
})

const currentTemplate = computed(
  () => templates.value.find(t => t.id === selectedTemplateId.value) || templates.value[0]
)

const localizedCurrentTemplate = computed(() => localizeTemplate(currentTemplate.value))

const visualActions = computed<any[]>(() => {
  const norm = compileResult.value?.normalizedJson
  return Array.isArray(norm?.actions) ? norm.actions : []
})

function selectQuickPreset(tplId: string) {
  selectedCategory.value = 'all'
  templateSearchQuery.value = ''
  const tpl = templates.value.find(t => t.id === tplId)
  if (tpl) selectTemplate(tpl, false)
}

async function selectTemplate(tpl: any, scrollToWorkspace = false) {
  selectedTemplateId.value = tpl.id
  expandedHexFields.value = {}
  const defaults: Record<string, any> = {}
  for (const p of tpl.parameters || []) {
    defaults[p.key] = p.defaultValue
  }
  templateParamValues.value = defaults
  saveContractTitle.value = localizeTemplate(tpl).displayName
  await compileFromTemplateParams()
  if (scrollToWorkspace && typeof document !== 'undefined' && window.innerWidth < 1024) {
    document.getElementById('mescal-workspace-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

async function compileFromTemplateParams() {
  if (!currentTemplate.value) return
  const res = await $fetch<any>('/api/templates', {
    method: 'POST',
    body: {
      templateId: currentTemplate.value.id,
      params: templateParamValues.value,
      network: selectedNetwork.value
    }
  })
  compileResult.value = res.compiled
  editorText.value =
    codeFormat.value === 'yaml'
      ? res.compiled.yaml
      : JSON.stringify(res.compiled.normalizedJson, null, 2)
}

let paramTimer: ReturnType<typeof setTimeout> | null = null
function onTemplateParamChange() {
  if (paramTimer) clearTimeout(paramTimer)
  paramTimer = setTimeout(() => {
    compileFromTemplateParams()
  }, 180)
}

async function compileEditorNow() {
  const res = await $fetch<any>('/api/compile', {
    method: 'POST',
    body: {
      input: editorText.value,
      network: selectedNetwork.value
    }
  })
  compileResult.value = res
}

let compileTimer: ReturnType<typeof setTimeout> | null = null
function debouncedCompile() {
  if (compileTimer) clearTimeout(compileTimer)
  compileTimer = setTimeout(() => {
    compileEditorNow()
  }, 260)
}

function switchCodeSyntax(fmt: 'json' | 'yaml') {
  codeFormat.value = fmt
  if (compileResult.value?.valid) {
    editorText.value =
      fmt === 'yaml'
        ? compileResult.value.yaml
        : JSON.stringify(compileResult.value.normalizedJson, null, 2)
  }
}

async function fillRandomPubkey(fieldKey: string) {
  const kp = generateClientKeypair(selectedNetwork.value)
  if (kp?.publicKeyCompressed) {
    templateParamValues.value[fieldKey] = kp.publicKeyCompressed
    await compileFromTemplateParams()
    announce(`${t('btnGenKey')}: ${kp.publicKeyCompressed.slice(0, 18)}...`)
  }
}

async function applyInlineSecretToField(fieldKey: string, showToast = false) {
  const secret = inlineSecretText.value || 'KRISTA2026'
  lastSecretPreimage.value = secret
  const res = await $fetch<any>('/api/crypto', {
    method: 'POST',
    body: { action: 'hash', input: secret, mode: 'text' }
  })
  if (res?.hash160) {
    templateParamValues.value[fieldKey] = res.hash160
    await compileFromTemplateParams()
    if (showToast) {
      announce(`HASH160("${secret}") = ${res.hash160}`)
    }
  }
}

function setLockTimeOffset(fieldKey: string, secondsToAdd: number) {
  templateParamValues.value[fieldKey] = Math.floor(Date.now() / 1000) + secondsToAdd
  compileFromTemplateParams()
}

function unixToDatetimeLocal(val: any): string {
  const n = Number(val || 0)
  if (n < 500_000_000) return ''
  const d = new Date(n * 1000)
  const pad = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function onDatetimePickerChange(fieldKey: string, e: Event) {
  const target = e.target as HTMLInputElement | null
  if (!target?.value) return
  const parsedMs = new Date(target.value).getTime()
  if (Number.isFinite(parsedMs) && parsedMs > 0) {
    templateParamValues.value[fieldKey] = Math.floor(parsedMs / 1000)
    compileFromTemplateParams()
  }
}

function formatLockTimePreview(val: any): string {
  const n = Number(val || 0)
  if (!n) return ''
  if (n < 500_000_000) {
    return `${t('lockBlockPreview')}${n.toLocaleString()}`
  }
  return `${t('lockTimePreview')} ${new Date(n * 1000).toISOString().replace('T', ' ').slice(0, 19)} UTC`
}

async function appendVisualBlock() {
  const currentObj = compileResult.value?.normalizedJson
    ? JSON.parse(JSON.stringify(compileResult.value.normalizedJson))
    : { type: 'contract', name: 'CustomContract', actions: [] }

  const r = newBlockRole.value
  const newAct: Record<string, any> = { type: 'basic', role: r }
  if (r === 'lock-time') {
    newAct.time = 1795000000
    newAct.inputs = [{ name: 'lock-time', type: 'number', value: 1795000000 }]
  } else if (r === 'check-signature-verification') {
    const pk = '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798'
    newAct.pubkey = pk
    newAct.inputs = [{ name: 'public-key', type: 'pubkey', value: pk }]
  } else if (r === 'equalverify-checksig') {
    const pkh = '751e76e8199196d454941c45d1b3a323f1433bd6'
    newAct['pubkey-hash'] = pkh
    newAct.inputs = [{ name: 'pubkey-hash', type: 'hash160', value: pkh }]
  } else if (r === 'hash160') {
    const h = 'b472a266d0bd89c13706a4132ccfb16f7c3b9fcb'
    newAct.mode = 'hash-equalverify'
    newAct.hash = h
    newAct.inputs = [{ name: 'hash160', type: 'hash160', value: h }]
  } else if (r === 'multi-signature') {
    const pks = [
      '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
      '02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5'
    ]
    newAct.m = 2
    newAct.n = 2
    newAct.pubkeys = pks
    newAct.inputs = [
      { name: 'm', type: 'number', value: 2 },
      { name: 'n', type: 'number', value: 2 },
      { name: 'Signatures', type: 'array', value: pks }
    ]
  } else if (r === 'coin-lock-miner') {
    const pk = '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798'
    const pkh = '751e76e8199196d454941c45d1b3a323f1433bd6'
    newAct.pubkey = pk
    newAct.time = 2900
    newAct['pubkey-hash'] = pkh
    newAct.inputs = [
      { name: 'public-key', type: 'pubkey', value: pk },
      { name: 'lock-time', type: 'number', value: 2900 },
      { name: 'pubkey-hash', type: 'hash160', value: pkh }
    ]
  } else if (r === 'pow-miner') {
    const pk = '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798'
    const pkh = '751e76e8199196d454941c45d1b3a323f1433bd6'
    const challengeHash = '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90'
    newAct.nonce = '00000000'
    newAct.challenge = challengeHash
    newAct.pubkey = pk
    newAct.time = 2900
    newAct['pubkey-hash'] = pkh
    newAct.inputs = [
      { name: 'nonce', type: 'string', value: '00000000' },
      { name: 'challenge', type: 'string', value: challengeHash },
      { name: 'public-key', type: 'pubkey', value: pk },
      { name: 'lock-time', type: 'number', value: 2900 },
      { name: 'pubkey-hash', type: 'hash160', value: pkh }
    ]
  } else if (r === 'number') {
    newAct.value = 1
    newAct.inputs = [{ name: 'value', type: 'number', value: 1 }]
  }

  currentObj.actions.push(newAct)
  editorText.value = JSON.stringify(currentObj, null, 2)
  await compileEditorNow()
}

async function moveVisualBlock(idx: number, delta: number) {
  const currentObj = JSON.parse(JSON.stringify(compileResult.value.normalizedJson))
  const target = idx + delta
  if (target < 0 || target >= currentObj.actions.length) return
  const temp = currentObj.actions[idx]
  currentObj.actions[idx] = currentObj.actions[target]
  currentObj.actions[target] = temp
  editorText.value = JSON.stringify(currentObj, null, 2)
  await compileEditorNow()
}

async function removeVisualBlock(idx: number) {
  const currentObj = JSON.parse(JSON.stringify(compileResult.value.normalizedJson))
  if (currentObj.actions.length <= 1) return
  currentObj.actions.splice(idx, 1)
  editorText.value = JSON.stringify(currentObj, null, 2)
  await compileEditorNow()
}

async function saveCompiledContract(fundViaRpc = false) {
  if (!compileResult.value?.valid) return
  const res = await $fetch<any>('/api/contracts', {
    method: 'POST',
    body: {
      action: 'save',
      title: saveContractTitle.value || compileResult.value.contractName,
      templateId: selectedTemplateId.value,
      category: currentTemplate.value?.category || 'custom',
      network: selectedNetwork.value,
      amountKrista: saveContractAmount.value || 100,
      mescalJson: compileResult.value.normalizedJson,
      fundViaRpc
    }
  })
  if (res?.ok) {
    await refreshContracts()
    await refreshStatus()
    announce(`${t('btnSaveRegistry')}: ${res.contract.title}`)
  }
}

// Inspector State
const inspectQuery = ref('')
const inspectLoading = ref(false)
const inspectResult = ref<any>(null)

async function runInspection(customQuery?: string) {
  const q = (customQuery ?? inspectQuery.value).trim()
  if (!q) return
  inspectQuery.value = q
  inspectLoading.value = true
  try {
    inspectResult.value = await $fetch('/api/inspect', {
      method: 'POST',
      body: {
        query: q,
        network: selectedNetwork.value
      }
    })
  } finally {
    inspectLoading.value = false
  }
}

function selectTrackedForInspect(c: any) {
  runInspection(c.id)
}

function loadDecompiledIntoBuilder(contractJson: any) {
  isDevMode.value = true
  activeTab.value = 'builder'
  builderMode.value = 'code'
  codeFormat.value = 'json'
  editorText.value = JSON.stringify(contractJson, null, 2)
  compileEditorNow()
}

// Unlock / Spend Wizard State
const unlockForm = ref({
  contractId: '',
  txid: '',
  vout: 0,
  spendAmount: 100,
  inputAmountSats: undefined as number | undefined,
  prevScriptPubKeyHex: '',
  destinationAddress: '',
  lockTime: 0,
  scriptHex: '',
  controlBlockHex: '',
  appendTaprootScriptPath: true,
  privateKeyWif: '',
  stackItems: [
    { type: 'signature', value: '' },
    { type: 'preimage_text', value: 'KRISTA2026' }
  ] as Array<{ type: string; value: string }>
})
const unlockResult = ref<any>(null)

function applyUnlockPersonaKey(persona: { nameTr: string; nameEn: string; privkeyHex: string }) {
  if (selectedNetwork.value === 'mainnet') return
  unlockForm.value.privateKeyWif = persona.privkeyHex
  buildUnlockTransaction(false)
  announce(`${locale.value === 'tr' ? persona.nameTr : persona.nameEn} özel anahtarı ile imzalandı`)
}

const activeUnlockBranches = computed<any[]>(() => {
  const c = trackedContracts.value.find(item => item.id === unlockForm.value.contractId)
  if (c?.summary?.branches?.length) return c.summary.branches
  return compileResult.value?.summary?.branches || []
})

function selectUnlockBranchPreset(branch: any, idx: number) {
  selectedUnlockBranchIdx.value = idx
  populateStackFromBranch(branch, idx)
  buildUnlockTransaction(false)
}

function onSelectUnlockContract() {
  const c = trackedContracts.value.find(item => item.id === unlockForm.value.contractId)
  if (!c) return
  unlockForm.value.txid = c.txid || '8f3e4c91a72d0b6e5c4a19f2e3b8d7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0'
  unlockForm.value.vout = c.vout ?? 0
  const amountKrista = c.amountKrista || 100
  unlockForm.value.spendAmount = amountKrista
  unlockForm.value.inputAmountSats = Math.round(amountKrista * 1e8)
  const useTaproot = c.taproot?.spendable !== false
  unlockForm.value.appendTaprootScriptPath = useTaproot
  unlockForm.value.scriptHex = useTaproot && c.taproot?.leafScript ? c.taproot.leafScript : c.scriptHex
  unlockForm.value.controlBlockHex = c.taproot?.controlBlock || ''
  unlockForm.value.prevScriptPubKeyHex = useTaproot ? (c.taproot?.scriptPubKey || '') : ''
  selectedUnlockBranchIdx.value = 0
  const firstBranch = c.summary?.branches?.[0]
  if (firstBranch) {
    populateStackFromBranch(firstBranch, 0)
  }
}

function populateStackFromBranch(branch: any, _branchIdx: number) {
  const items: Array<{ type: string; value: string }> = []
  unlockForm.value.lockTime = branch.requiresLockTime || 0
  const isTaproot = Boolean(unlockForm.value.appendTaprootScriptPath)
  const placeholderSig =
    '3044022079be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f817980220483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b801'

  if (branch.hasMultiSig && isTaproot) {
    // BIP-342 OP_CHECKSIGADD: n slots (bottom = pk_{n-1} .. top = pk_0); place skipped empty slots before required sigs
    const total = Math.max(1, Number(branch.totalSigners || branch.pubkeys?.length || branch.requiresSignatures || 1))
    const req = Math.min(total, Math.max(1, Number(branch.requiresSignatures || 1)))
    for (let i = 0; i < total - req; i++) {
      items.push({ type: 'number', value: '0' })
    }
    for (let i = 0; i < req; i++) {
      items.push({ type: 'signature', value: placeholderSig })
    }
  } else {
    if (branch.hasMultiSig || branch.requiresSignatures > 1) {
      items.push({ type: 'number', value: '0' })
    }
    for (let i = 0; i < (branch.requiresSignatures || 1); i++) {
      items.push({ type: 'signature', value: placeholderSig })
    }
  }
  if (branch.pubkeyHashes?.length || branch.requiresCoinLockMiner || branch.requiresPowMiner) {
    items.push({
      type: 'pubkey',
      value: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798'
    })
  }
  if (branch.requiresPreimageHash160) {
    items.push({ type: 'preimage_text', value: lastSecretPreimage.value || 'KRISTA2026' })
  } else if (branch.pathLabel?.includes('IF (TRUE)')) {
    if (branch.conditionExprKind !== 'checksig' && branch.conditionExprKind !== 'multisig') {
      items.push({ type: 'branch_bool', value: 'TRUE' })
    }
  } else if (branch.pathLabel?.includes('ELSE (FALSE)')) {
    if (branch.conditionExprKind === 'multisig') {
      const dummyZeroCount = isTaproot
        ? Number(branch.conditionExprN || branch.conditionExprM || 2)
        : Number(branch.conditionExprM || 2) + 1
      for (let i = 0; i < dummyZeroCount; i++) {
        items.push({ type: 'number', value: '0' })
      }
    } else {
      items.push({ type: 'branch_bool', value: 'FALSE' })
    }
  }
  unlockForm.value.stackItems = items
}

function simulateCompiledBranch(branchIdx = 0) {
  activeTab.value = 'unlock'
  selectedUnlockBranchIdx.value = branchIdx
  if (compileResult.value?.valid) {
    const taproot = compileResult.value.taproot
    const useTaproot = taproot?.spendable !== false
    unlockForm.value.appendTaprootScriptPath = useTaproot
    unlockForm.value.scriptHex =
      useTaproot && taproot?.leafScript ? taproot.leafScript : compileResult.value.scriptHex
    unlockForm.value.controlBlockHex = taproot?.controlBlock || ''
    unlockForm.value.prevScriptPubKeyHex = useTaproot ? (taproot?.scriptPubKey || '') : ''
    if (!unlockForm.value.inputAmountSats && unlockForm.value.spendAmount) {
      unlockForm.value.inputAmountSats = Math.round(unlockForm.value.spendAmount * 1e8)
    }
    const br = compileResult.value.summary?.branches?.[branchIdx]
    if (br) {
      populateStackFromBranch(br, branchIdx)
    }
    buildUnlockTransaction(false)
  }
}

function openUnlockWizardWithBranch(inspected: any, branchIdx: number) {
  activeTab.value = 'unlock'
  selectedUnlockBranchIdx.value = branchIdx
  unlockForm.value.contractId = inspected.contractId || ''
  unlockForm.value.txid =
    inspected.txid || '8f3e4c91a72d0b6e5c4a19f2e3b8d7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0'
  unlockForm.value.vout = inspected.vout ?? 0
  const amountKrista = inspected.amountKrista || 100
  unlockForm.value.spendAmount = amountKrista
  unlockForm.value.inputAmountSats = Math.round(amountKrista * 1e8)
  const targetTaproot = inspected.taproot || inspected.decompiled?.taproot
  const useTaproot = targetTaproot?.spendable !== false
  unlockForm.value.appendTaprootScriptPath = useTaproot
  unlockForm.value.scriptHex =
    useTaproot && targetTaproot?.leafScript
      ? targetTaproot.leafScript
      : inspected.decompiled?.scriptHex || ''
  unlockForm.value.controlBlockHex = targetTaproot?.controlBlock || ''
  unlockForm.value.prevScriptPubKeyHex = useTaproot ? (targetTaproot?.scriptPubKey || '') : ''
  const br = inspected.decompiled?.summary?.branches?.[branchIdx]
  if (br) {
    populateStackFromBranch(br, branchIdx)
  }
  buildUnlockTransaction(false)
}

function addUnlockStackItem() {
  unlockForm.value.stackItems.push({ type: 'signature', value: '' })
}

async function buildUnlockTransaction(broadcastViaRpc = false) {
  const { privateKeyWif, ...serverPayload } = unlockForm.value
  const previewRes = await $fetch<any>('/api/contracts', {
    method: 'POST',
    body: {
      action: 'unlock',
      network: selectedNetwork.value,
      ...serverPayload,
      broadcastViaRpc: false
    }
  })

  const rawKey = (privateKeyWif || '').trim()
  if (rawKey && previewRes?.sighashHex) {
    const scheme = (serverPayload as any).signatureScheme === 'schnorr' ? 'schnorr' : 'ecdsa'
    const localSig = signSighashLocally(previewRes.sighashHex, rawKey, scheme)
    if (!localSig.valid || !localSig.signatureHex) {
      unlockResult.value = {
        ...previewRes,
        signingError: localSig.error || 'Local signing failed'
      }
      return
    }

    const signedStack = serverPayload.stackItems.map(item => ({ ...item }))
    const sigIdx = signedStack.findIndex(i => i.type === 'signature')
    if (sigIdx !== -1) {
      signedStack[sigIdx]!.value = localSig.signatureHex
    } else {
      signedStack.unshift({ type: 'signature', value: localSig.signatureHex })
    }
    const pkIdx = signedStack.findIndex(i => i.type === 'pubkey')
    if (pkIdx !== -1 && localSig.signerPubkey) {
      signedStack[pkIdx]!.value = localSig.signerPubkey
    }

    unlockForm.value.stackItems = signedStack
    const finalRes = await $fetch<any>('/api/contracts', {
      method: 'POST',
      body: {
        action: 'unlock',
        network: selectedNetwork.value,
        ...serverPayload,
        stackItems: signedStack,
        broadcastViaRpc
      }
    })
    unlockResult.value = {
      ...finalRes,
      signatureHex: localSig.signatureHex,
      signerPubkey: localSig.signerPubkey,
      signingError: null
    }
  } else {
    unlockResult.value = broadcastViaRpc
      ? await $fetch('/api/contracts', {
          method: 'POST',
          body: {
            action: 'unlock',
            network: selectedNetwork.value,
            ...serverPayload,
            broadcastViaRpc
          }
        })
      : previewRes
  }
  announce(t('btnBuildUnlockScript'))
}

// Crypto Toolkit State
const generatedKey = ref<any>(null)
const hashInputText = ref('KRISTA2026')
const hashOutput = ref<any>(null)

async function generateNewKeypair() {
  generatedKey.value = generateClientKeypair(selectedNetwork.value)
}

async function calculateHashes() {
  hashOutput.value = await $fetch<any>('/api/crypto', {
    method: 'POST',
    body: { action: 'hash', input: hashInputText.value, mode: 'text' }
  })
}

async function copyText(text: string, label: string) {
  if (!text) return
  await navigator.clipboard.writeText(text)
  copiedLabel.value = label
  setTimeout(() => {
    if (copiedLabel.value === label) copiedLabel.value = ''
  }, 1600)
  announce(`${label} ${t('copiedToast')}`)
}

function applyTheme(dark: boolean) {
  isDark.value = dark
  const theme = dark ? 'dark' : 'light'
  colorMode.preference = theme
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.classList.toggle('light', !dark)
    const meta = document.querySelector('meta[name="color-scheme"]')
    if (meta) meta.setAttribute('content', theme)
    localStorage.setItem('color-scheme', theme)
    localStorage.setItem('krista-theme', theme)
  }
}

function toggleTheme() {
  applyTheme(!isDark.value)
}

async function refreshAll() {
  await Promise.all([refreshStatus(), refreshContracts(), compileFromTemplateParams()])
}

onMounted(async () => {
  window.addEventListener('click', handleOutsideClick)

  const savedLang = localStorage.getItem('mescal_locale') as LocaleCode | null
  if (savedLang) {
    setLocale(savedLang)
  }

  const savedTheme = localStorage.getItem('krista-theme') || localStorage.getItem('color-scheme')
  applyTheme(savedTheme ? savedTheme === 'dark' : true)

  const syncAria = (e: Event) => {
    const el = e.target as HTMLElement | null
    if (!el || !el.matches?.('input, textarea, select')) return
    if (el.matches(':user-invalid')) {
      el.setAttribute('aria-invalid', 'true')
    } else {
      el.removeAttribute('aria-invalid')
    }
  }
  document.addEventListener('blur', syncAria, true)
  document.addEventListener('input', syncAria, true)

  if (templates.value.length > 0) {
    const initialTpl = templates.value.find(t => t.id === 'htlc-atomic-swap') || templates.value[0]
    await selectTemplate(initialTpl)
  }
  if (trackedContracts.value.length > 0) {
    unlockForm.value.contractId = trackedContracts.value[0].id
    onSelectUnlockContract()
    await runInspection(trackedContracts.value[0].id)
    await buildUnlockTransaction(false)
  }
  await Promise.all([generateNewKeypair(), calculateHashes()])
})

onUnmounted(() => {
  window.removeEventListener('click', handleOutsideClick)
})
</script>
