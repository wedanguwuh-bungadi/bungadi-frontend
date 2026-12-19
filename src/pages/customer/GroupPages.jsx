import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, Copy, Crown, Plus, Share2, UserMinus, Users } from 'lucide-react';
import { cancelGroupOrder, getGroupOrder, joinGroupOrder, removeGroupMember, setGroupReady } from '../../lib/api';
import { flushGroupCart } from '../../lib/group';
import { useMenu } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { formatRupiah } from '../../utils/format';
import { cartLines } from '../../utils/order';
import { Loading, MenuThumb, Stepper, btnPrimary, btnSecondary, cx, input } from '../../components/ui';

// ---------- Gabung lewat link undangan (/grup/GRP-XXXXXX?table=M01) ----------

export function GroupJoinPage() {
  const { code } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { customerName, setCustomerName, setTable } = useSession();
  const [group, setGroup] = useState(null);
  const [error, setError] = useState('');
  const [name, setName] = useState(customerName);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getGroupOrder(code)
      .then((g) => {
        if (!active) return;
        // HP ini sudah anggota grup ini: langsung ke ruang grup
        if (g.current_member && g.status === 'open') {
          setTable(g.table);
          navigate('/keranjang', { replace: true });
          return;
        }
        setGroup(g);
      })
      .catch((err) => active && setError(err.status === 404 ? 'Link group order tidak ditemukan.' : err.message));
    return () => {
      active = false;
    };
    // setTable dibuat ulang tiap render; cukup jalan sekali per kode grup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const join = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Isi namamu dulu supaya teman satu grup tahu pesanan siapa.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const g = await joinGroupOrder(code, name);
      setCustomerName(name.trim());
      setTable(g.table);
      navigate('/menu', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (!group && !error) return <Loading text="Membuka group order…" />;

  const host = group?.members.find((m) => m.is_host);
  const closed = group && group.status !== 'open';

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pt-10 pb-8">
      <Users strokeWidth={1.5} className="size-9 text-terakota-700" aria-hidden="true" />
      <h1 className="mt-4 font-display text-[30px] leading-tight text-kopi-950">
        {group ? `Pesan bareng di ${group.table.name}` : 'Group order'}
      </h1>

      {group && !closed && (
        <>
          <p className="mt-2 text-sm leading-relaxed text-kopi-700">
            <strong className="text-kopi-950">{host?.name ?? 'Temanmu'}</strong> mengajakmu memesan dari HP masing-masing. Pilihan semua anggota
            digabung jadi satu pesanan, lalu {host?.name ?? 'pembuat grup'} yang lanjut ke pembayaran.
          </p>
          <p className="mt-3 text-xs text-kopi-600">
            Sudah gabung: {group.members.map((m) => m.name).join(', ')}
          </p>

          <form onSubmit={join} noValidate className="mt-6">
            <label htmlFor="member-name" className="block text-[14px] font-semibold text-kopi-950">
              Namamu
            </label>
            <input
              id="member-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Budi"
              autoComplete="given-name"
              className={cx(input, 'mt-2')}
            />
            {error && (
              <p className="mt-2 text-xs font-semibold text-[#b42318]" role="alert">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className={cx(btnPrimary, 'mt-4 min-h-[52px] w-full')}>
              {busy ? 'Bergabung…' : 'Gabung & pilih menu'}
            </button>
          </form>
        </>
      )}

      {(closed || (!group && error)) && (
        <>
          <p className="mt-2 text-sm leading-relaxed text-kopi-700">
            {error ||
              (group.status === 'checked_out'
                ? 'Grup ini sudah dilanjutkan ke pembayaran, jadi tidak bisa ditambah anggota lagi.'
                : 'Group order ini sudah ditutup oleh pembuatnya.')}
          </p>
          <Link to={searchParams.get('table') ? `/meja/${searchParams.get('table')}` : '/menu'} className={cx(btnSecondary, 'mt-6')}>
            Pesan sendiri saja
          </Link>
        </>
      )}
    </div>
  );
}

// ---------- Ruang grup di halaman "Pesananmu" ----------

function ReadyBadge({ ready }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] font-semibold',
        ready ? 'bg-[#edf7f0] text-[#166534]' : 'bg-[#fdf4e7] text-[#9a4b0b]',
      )}
    >
      {ready && <Check strokeWidth={2} className="size-3" aria-hidden="true" />}
      {ready ? 'Sudah selesai memesan' : 'Belum selesai memilih'}
    </span>
  );
}

function ShareLink({ group }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const text = `Yuk pesan bareng di ${group.table.name}, pilih menumu lewat link ini:`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Group order Bu Ngadi', text, url: group.share_url });
        return;
      } catch {
        /* dibatalkan: jatuh ke salin link */
      }
    }
    try {
      await navigator.clipboard.writeText(group.share_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Salin link ini:', group.share_url);
    }
  };
  return (
    <section aria-label="Bagikan link grup" className="rounded-[8px] border border-kopi-200 bg-kopi-50/60 p-4">
      <p className="text-sm font-semibold text-kopi-950">Ajak teman semeja</p>
      <p className="mt-1 text-xs leading-relaxed text-kopi-600">
        Kirim link ini ke grup WhatsApp rombongan. Yang membuka link langsung masuk grup <strong>{group.group_code}</strong>.
      </p>
      <button type="button" onClick={share} className={cx(btnSecondary, 'mt-3 w-full')}>
        {copied ? <Check strokeWidth={1.75} className="size-4" aria-hidden="true" /> : navigator.share ? <Share2 strokeWidth={1.75} className="size-4" aria-hidden="true" /> : <Copy strokeWidth={1.75} className="size-4" aria-hidden="true" />}
        {copied ? 'Link tersalin' : 'Bagikan link grup'}
      </button>
    </section>
  );
}

function MemberCard({ member, isMe, canRemove, onRemove }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <li className="py-3.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="text-[15px] font-semibold text-kopi-950">{member.name}</p>
        {member.is_host && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-kopi-600">
            <Crown strokeWidth={1.75} className="size-3.5" aria-hidden="true" />
            Pembuat grup
          </span>
        )}
        {isMe && <span className="rounded-[4px] bg-kopi-100 px-1.5 py-0.5 text-[11px] font-semibold text-kopi-700">kamu</span>}
        <span className="ml-auto">
          <ReadyBadge ready={member.is_ready} />
        </span>
      </div>
      {member.items.length === 0 ? (
        <p className="mt-1 text-xs text-kopi-500">Belum memilih menu.</p>
      ) : (
        <ul className="mt-1.5 space-y-1 text-[13px] text-kopi-700">
          {member.items.map((it) => (
            <li key={it.id} className="flex justify-between gap-3">
              <span className={cx(!it.is_available && 'text-[#b42318] line-through')}>
                {it.quantity}× {it.menu_name}
                {it.variant_name ? ` (${it.variant_name})` : ''}
                {it.note ? `, ${it.note}` : ''}
              </span>
              <span className="shrink-0 tabular-nums">{formatRupiah(it.subtotal)}</span>
            </li>
          ))}
        </ul>
      )}
      {canRemove && (
        <div className="mt-2 flex justify-end gap-2">
          {confirm && (
            <button type="button" onClick={() => setConfirm(false)} className="min-h-[36px] px-2 text-xs font-semibold text-kopi-600">
              Batal
            </button>
          )}
          <button
            type="button"
            onClick={() => (confirm ? onRemove() : setConfirm(true))}
            className={cx(
              'inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] px-2.5 text-xs font-semibold',
              confirm ? 'bg-[#b42318] text-white' : 'border border-kopi-200 text-kopi-700 hover:bg-kopi-50',
            )}
          >
            <UserMinus strokeWidth={1.75} className="size-3.5" aria-hidden="true" />
            {confirm ? `Ya, keluarkan ${member.name}` : 'Keluarkan'}
          </button>
        </div>
      )}
    </li>
  );
}

export function GroupCart({ group, me, membership }) {
  const navigate = useNavigate();
  const { cart, itemNotes, setQty, setItemNote } = useSession();
  const { data: menu } = useMenu();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const lines = useMemo(() => (menu ? cartLines(menu, cart, itemNotes) : []), [menu, cart, itemNotes]);
  const isHost = membership.isHost;
  const waiting = group.member_count - group.ready_count;

  const run = async (key, fn) => {
    setBusy(key);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const toggleReady = () =>
    run('ready', async () => {
      // Kirim pilihan terakhir dulu supaya status siap tidak tertimpa kiriman tertunda
      if (!me.is_ready) await flushGroupCart(lines);
      await setGroupReady(!me.is_ready);
    });

  const others = group.members.filter((m) => m.id !== me.id);

  const checkoutHint = group.can_checkout
    ? 'Semua anggota sudah selesai memesan.'
    : group.total_items === 0
      ? 'Belum ada menu yang dipilih.'
      : (group.unavailable_items?.length ?? 0) > 0
        ? 'Ada menu yang habis. Minta anggotanya mengganti pilihan.'
        : `Menunggu ${waiting} dari ${group.member_count} anggota selesai memesan.`;

  const footer = (
    <>
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-medium text-kopi-600">
          Total grup ({group.total_items} item, {group.member_count} orang)
        </span>
        <span className="text-[20px] font-bold tabular-nums text-kopi-950">{formatRupiah(group.total_amount)}</span>
      </div>
      <p className="mt-1 text-xs text-kopi-600">{checkoutHint}</p>
      {isHost ? (
        <button
          type="button"
          disabled={!group.can_checkout}
          onClick={() => navigate('/pembayaran')}
          className={cx(btnPrimary, 'mt-2.5 min-h-[52px] w-full disabled:cursor-not-allowed disabled:opacity-50')}
        >
          Lanjut cara pembayaran
        </button>
      ) : (
        <p className="mt-2.5 rounded-[8px] bg-kopi-50 px-3 py-3 text-center text-[13px] font-medium text-kopi-700">
          {group.members.find((m) => m.is_host)?.name ?? 'Pembuat grup'} yang akan lanjut ke pembayaran.
        </p>
      )}
    </>
  );

  return (
    <div className="mx-auto max-w-[1120px] px-4 pt-5 pb-48 sm:px-6 md:pt-6 lg:px-10 lg:pb-12">
      <div className="lg:grid lg:grid-cols-[1fr_380px] lg:items-start lg:gap-8">
        <div className="min-w-0 space-y-6">
          {/* HP: link undangan paling atas supaya host langsung bisa membagikannya */}
          <div className="lg:hidden">
            <ShareLink group={group} />
          </div>
          {/* Pilihan sendiri: bisa diubah sampai grup checkout */}
          <section aria-label="Pilihanku">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-semibold text-kopi-950">Pilihanku ({membership.name})</h2>
              <ReadyBadge ready={me.is_ready} />
            </div>
            {lines.length === 0 ? (
              <p className="mt-3 text-sm text-kopi-600">Kamu belum memilih menu.</p>
            ) : (
              <ul className="mt-3 divide-y divide-kopi-100 border-y border-kopi-200">
                {lines.map((line) => (
                  <li key={line.key} className="py-3.5">
                    <div className="flex items-start gap-3">
                      <MenuThumb item={line.item} className="size-[52px]" width={52} height={52} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold leading-snug text-kopi-950">{line.name}</p>
                        {line.choice && <p className="text-xs font-medium text-kopi-600">{line.choice}</p>}
                        <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-terakota-700">
                          {formatRupiah(line.price * line.qty)}
                        </p>
                      </div>
                      <Stepper value={line.qty} onChange={(next) => setQty(line.key, next)} />
                    </div>
                    <div className="mt-2.5 space-y-1.5">
                      {line.notes.map((portionNote, idx) => (
                        <div key={idx} className={line.qty > 1 ? 'flex items-center gap-2' : undefined}>
                          {line.qty > 1 && (
                            <label htmlFor={`gnote-${line.key}-${idx}`} className="w-[52px] shrink-0 text-[11.5px] font-semibold text-kopi-600">
                              Porsi {idx + 1}
                            </label>
                          )}
                          <label htmlFor={`gnote-${line.key}-${idx}`} className="sr-only">
                            Catatan untuk {line.name} porsi {idx + 1}
                          </label>
                          <input
                            id={`gnote-${line.key}-${idx}`}
                            type="text"
                            value={portionNote}
                            onChange={(e) => setItemNote(line.key, e.target.value, idx)}
                            placeholder={
                              line.qty > 1
                                ? `Catatan porsi ${idx + 1} (mis. gula dipisah)`
                                : 'Catatan hidangan ini (mis. gula dipisah)'
                            }
                            className="min-h-[40px] w-full rounded-[6px] border border-kopi-200 bg-kopi-50/60 px-3 text-xs text-kopi-900 placeholder:text-kopi-500 focus:border-terakota-700 focus:bg-kertas"
                          />
                        </div>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Link to="/menu" className={cx(btnSecondary, 'rounded-[6px] border-dashed bg-transparent text-[13px]')}>
                <Plus strokeWidth={1.75} className="size-4 text-terakota-700" aria-hidden="true" />
                {lines.length === 0 ? 'Pilih menu' : 'Tambah menu lain'}
              </Link>
              <button
                type="button"
                disabled={busy === 'ready'}
                onClick={toggleReady}
                className={cx(me.is_ready ? btnSecondary : btnPrimary, 'text-[14px]')}
              >
                {busy === 'ready' ? 'Menyimpan…' : me.is_ready ? 'Ubah pilihan lagi' : 'Selesai memesan'}
              </button>
            </div>
            {me.is_ready && (
              <p className="mt-2 text-xs text-kopi-600">Mengubah keranjang otomatis membuat statusmu kembali "Belum selesai memilih".</p>
            )}
          </section>

          {/* Anggota lain, ter-update langsung */}
          <section aria-label="Anggota grup">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[17px] font-semibold text-kopi-950">Anggota grup</h2>
              <span className="text-xs text-kopi-600">
                {group.ready_count} dari {group.member_count} selesai
              </span>
            </div>
            {others.length === 0 ? (
              <p className="mt-3 text-sm text-kopi-600">Belum ada yang bergabung. Bagikan link grup ke temanmu.</p>
            ) : (
              <ul className="mt-1 divide-y divide-kopi-100">
                {others.map((m) => (
                  <MemberCard
                    key={m.id}
                    member={m}
                    isMe={false}
                    canRemove={isHost}
                    onRemove={() => run(`rm-${m.id}`, () => removeGroupMember(m.id))}
                  />
                ))}
              </ul>
            )}
          </section>

          {error && (
            <p className="rounded-[8px] border border-[#f5c7c2] bg-[#fdf1f0] p-3 text-sm text-[#b42318]" role="alert">
              {error}
            </p>
          )}

          {isHost && (
            <button
              type="button"
              disabled={busy === 'cancel'}
              onClick={() => run('cancel', cancelGroupOrder)}
              className="min-h-[44px] text-[13px] font-semibold text-kopi-600 underline underline-offset-2 hover:text-[#b42318]"
            >
              Batalkan group order
            </button>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[84px] lg:mt-0">
          <div className="hidden lg:block">
            <ShareLink group={group} />
          </div>
          <div className="hidden rounded-[10px] border border-kopi-200 bg-kertas p-5 lg:block">{footer}</div>
        </aside>
      </div>

      {/* Bilah bawah HP & tablet */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-kopi-200 bg-kertas/95 px-4 py-3.5 backdrop-blur-sm lg:hidden">
        <div className="mx-auto max-w-[1040px]">{footer}</div>
      </div>
    </div>
  );
}
