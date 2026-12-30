import React, { useState } from 'react';
import {
  Check,
  Coins,
  Gift,
  Heart,
  Lock,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { RARITY_COLORS, SKINS } from '../game/catalog';
import { STORE_CATEGORIES, STORE_ITEMS } from '../game/economyCatalog';
import {
  LoadoutSelection,
  PlayerSave,
  StoreCategory,
  StoreItemDef,
} from '../game/types';
import { DiamondIcon } from './DiamondStoreModal';

interface StoreOverlayProps {
  save: PlayerSave;
  onClose: () => void;
  onOpenDiamondStore: () => void;
  onOpenRedeem: () => void;
  onBuyStoreItem: (item: StoreItemDef) => string | null;
  onEquipItem: (item: StoreItemDef) => void;
  onToggleWishlist: (itemId: string) => void;
  onPreviewLoadout: (patch: Partial<LoadoutSelection>) => void;
}

export const StoreOverlay: React.FC<StoreOverlayProps> = ({
  save,
  onClose,
  onOpenDiamondStore,
  onOpenRedeem,
  onBuyStoreItem,
  onEquipItem,
  onToggleWishlist,
  onPreviewLoadout,
}) => {
  const [category, setCategory] = useState<StoreCategory>('fashion');
  const [message, setMessage] = useState<string | null>(null);
  const [selected, setSelected] = useState<StoreItemDef | null>(
    STORE_ITEMS.find((i) => i.category === 'fashion') ?? null
  );

  const items = STORE_ITEMS.filter((i) => i.category === category);

  const isOwned = (item: StoreItemDef): boolean => {
    if (item.isCrate || item.grantsTicket) return false;
    if (item.grantsSkinId) return save.unlockedSkins.includes(item.grantsSkinId);
    if (item.grantsCharacterId) return save.unlockedCharacters.includes(item.grantsCharacterId);
    if (item.grantsPetId) return save.unlockedPets.includes(item.grantsPetId);
    if (item.grantsEmoteId) return save.unlockedEmotes.includes(item.grantsEmoteId);
    return false;
  };

  const isEquipped = (item: StoreItemDef): boolean => {
    if (item.grantsCharacterId) return save.loadout.characterId === item.grantsCharacterId;
    if (item.grantsPetId) return save.loadout.petId === item.grantsPetId;
    if (item.grantsSkinId) {
      const skin = SKINS.find((s) => s.id === item.grantsSkinId);
      if (!skin) return false;
      const l = save.loadout;
      return (
        l.weaponSkinId === skin.id ||
        l.outfitSkinId === skin.id ||
        l.headgearSkinId === skin.id ||
        l.maskSkinId === skin.id ||
        l.backpackSkinId === skin.id ||
        l.shoesSkinId === skin.id ||
        l.parachuteSkinId === skin.id ||
        l.glooSkinId === skin.id
      );
    }
    return false;
  };

  const handleSelect = (item: StoreItemDef) => {
    setSelected(item);
    setMessage(null);
    if (item.grantsCharacterId) {
      onPreviewLoadout({ characterId: item.grantsCharacterId });
    } else if (item.grantsPetId) {
      onPreviewLoadout({ petId: item.grantsPetId });
    } else if (item.grantsSkinId) {
      const skin = SKINS.find((s) => s.id === item.grantsSkinId);
      if (skin) {
        if (skin.slot === 'weapon') onPreviewLoadout({ weaponSkinId: skin.id });
        if (skin.slot === 'outfit' || skin.slot === 'bundle') onPreviewLoadout({ outfitSkinId: skin.id });
        if (skin.slot === 'headgear') onPreviewLoadout({ headgearSkinId: skin.id });
        if (skin.slot === 'mask') onPreviewLoadout({ maskSkinId: skin.id });
        if (skin.slot === 'backpack') onPreviewLoadout({ backpackSkinId: skin.id });
        if (skin.slot === 'shoes') onPreviewLoadout({ shoesSkinId: skin.id });
        if (skin.slot === 'parachute') onPreviewLoadout({ parachuteSkinId: skin.id });
        if (skin.slot === 'gloo_wall') onPreviewLoadout({ glooSkinId: skin.id });
      }
    }
  };

  const handleBuy = (item: StoreItemDef) => {
    if (item.currency === 'diamond') {
      onOpenDiamondStore();
      return;
    }
    const res = onBuyStoreItem(item);
    if (res) setMessage(res);
  };

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col">
      {/* Top Header */}
      <div className="pointer-events-auto flex items-center justify-between border-b border-white/15 bg-slate-950/92 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <ShoppingBag size={20} className="text-amber-400" />
          <div>
            <div className="font-display text-xl font-bold uppercase tracking-wider text-white leading-none">
              ISLAND STORE
            </div>
            <div className="text-[10px] uppercase tracking-widest text-slate-400">
              Live 3D Preview · Gold & Coming Soon Diamonds
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-bold font-mono-hud text-amber-300">
            <Coins size={13} />
            {save.coins.toLocaleString()}
          </div>
          <button
            onClick={onOpenDiamondStore}
            className="flex items-center gap-1.5 border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 px-2.5 py-1 text-xs font-bold font-mono-hud text-sky-200 transition"
          >
            <DiamondIcon size={14} />
            <span>{save.diamonds}</span>
            <span className="ml-0.5 border border-sky-300/60 px-1 text-[10px] leading-tight">+</span>
          </button>
          <button
            onClick={onClose}
            className="border border-white/20 bg-slate-900 hover:bg-slate-800 p-1.5 text-slate-200 transition"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Main Split — Left categories + Right items panel leaving center open for 3D preview! */}
      <div className="flex-1 flex overflow-hidden">
        {/* Category Rail */}
        <div className="pointer-events-auto w-36 sm:w-44 overflow-y-auto border-r border-white/15 bg-slate-950/90 p-2 space-y-1">
          {STORE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                if (cat.id === 'redeem') {
                  onOpenRedeem();
                  return;
                }
                setCategory(cat.id);
                setMessage(null);
                const first = STORE_ITEMS.find((i) => i.category === cat.id) ?? null;
                if (first) handleSelect(first);
              }}
              className={`w-full text-left px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider transition flex items-center justify-between ${
                category === cat.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="truncate">{cat.label}</span>
              {cat.id === 'redeem' && <Tag size={12} />}
            </button>
          ))}
        </div>

        {/* Center transparent window so live sculpted 3D character stays visible! */}
        <div className="hidden lg:flex flex-1 flex-col justify-end p-5 pointer-events-none">
          {selected && (
            <div className="pointer-events-auto max-w-sm border border-white/15 bg-slate-950/88 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div
                    className="text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: RARITY_COLORS[selected.rarity] }}
                  >
                    {selected.rarity}
                  </div>
                  <div className="font-display text-2xl font-bold uppercase text-white leading-tight">
                    {selected.name}
                  </div>
                </div>
                <button
                  onClick={() => onToggleWishlist(selected.id)}
                  className="p-1.5 border border-white/15 hover:bg-white/10 text-slate-200"
                  title="Wishlist"
                >
                  <Heart
                    size={15}
                    className={save.wishlist.includes(selected.id) ? 'fill-rose-500 text-rose-500' : ''}
                  />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-300">{selected.description}</p>
            </div>
          )}
        </div>

        {/* Right Items Grid */}
        <div className="pointer-events-auto flex-1 lg:flex-none lg:w-[430px] overflow-y-auto border-l border-white/15 bg-slate-950/92 p-3">
          {message && (
            <div className="mb-3 flex items-center gap-2 border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200">
              <Sparkles size={14} className="shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {items.map((item) => {
              const owned = isOwned(item);
              const equipped = isEquipped(item);
              const wish = save.wishlist.includes(item.id);
              const rColor = RARITY_COLORS[item.rarity];
              const isDia = item.currency === 'diamond';
              const active = selected?.id === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  className={`cursor-pointer border p-2.5 transition flex flex-col justify-between ${
                    active
                      ? 'border-amber-400 bg-slate-900'
                      : 'border-white/12 bg-slate-900/75 hover:border-white/30'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <span
                        className="text-[10px] font-bold uppercase tracking-widest"
                        style={{ color: rColor }}
                      >
                        {item.rarity}
                      </span>
                      <div className="flex items-center gap-1">
                        {item.badge && (
                          <span className="bg-amber-500 text-slate-950 px-1.5 py-0.5 text-[9px] font-black uppercase">
                            {item.badge}
                          </span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleWishlist(item.id);
                          }}
                          className="p-0.5 text-slate-400 hover:text-rose-400"
                          title="Add to Wishlist"
                        >
                          <Heart
                            size={13}
                            className={wish ? 'fill-rose-500 text-rose-500' : ''}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Visual color swatch preview */}
                    <div
                      className="mt-2 h-14 w-full border border-white/10 relative overflow-hidden flex items-center justify-center"
                      style={{
                        background: `linear-gradient(135deg, ${item.primaryColor} 0%, ${item.accentColor} 100%)`,
                      }}
                    >
                      {item.isCrate && <Gift size={26} className="text-white drop-shadow" />}
                      {isDia && (
                        <span className="absolute right-1.5 top-1.5 bg-slate-950/80 border border-sky-400/50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-sky-300 flex items-center gap-1">
                          <Lock size={9} /> Coming Soon
                        </span>
                      )}
                      {owned && (
                        <span className="absolute left-1.5 top-1.5 bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white flex items-center gap-0.5">
                          <Check size={9} /> Owned
                        </span>
                      )}
                    </div>

                    <div className="mt-2 font-display text-base font-bold uppercase tracking-wide text-white leading-tight">
                      {item.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">
                      {item.description}
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-xs font-bold font-mono-hud">
                      {isDia ? (
                        <>
                          <DiamondIcon size={13} />
                          <span className="text-sky-300">{item.price}</span>
                        </>
                      ) : (
                        <>
                          <Coins size={13} className="text-amber-400" />
                          <span className="text-amber-300">
                            {item.price === 0 ? 'FREE' : item.price.toLocaleString()}
                          </span>
                        </>
                      )}
                    </div>

                    {owned ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEquipItem(item);
                          setMessage(`Equipped ${item.name}`);
                        }}
                        className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
                          equipped
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-700 hover:bg-slate-600 text-white'
                        }`}
                      >
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                    ) : isDia ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenDiamondStore();
                        }}
                        className="bg-sky-500/20 border border-sky-400/50 hover:bg-sky-500/35 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-200 transition"
                      >
                        Soon
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBuy(item);
                        }}
                        disabled={save.coins < item.price}
                        className="bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-400 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-950 transition"
                      >
                        {item.isCrate ? 'Open' : 'Buy'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
