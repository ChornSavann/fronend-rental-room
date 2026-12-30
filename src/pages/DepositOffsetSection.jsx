import { useEffect, useMemo, useRef } from "react";
import { ShieldCheck } from "lucide-react";

function fmt(v) {
  return `$${Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function DepositOffsetSection({
  invoiceRemaining = 0,
  cashAmount = 0,
  deposits = [],
  value,
  onChange,
  isEn = false,
}) {
  const autoSelectedRef = useRef(false);

  const safeValue = value || { enabled: false, depositId: "", amount: 0 };

  const availableDeposits = useMemo(
    () =>
      deposits
        .map((d) => {
          const fallbackAvail =
            Number(d.deposit_amount || 0) -
            Number(d.applied_amount || 0) -
            Number(d.utility_arrears || 0) -
            Number(d.damage_fee || 0) -
            Number(d.other_deductions || 0) -
            Number(d.refund_amount || 0);

          const avail = Math.max(
            0,
            Number(d.remaining_amount ?? fallbackAvail),
          );
          return { ...d, avail };
        })
        .filter((d) => d.avail > 0),
    [deposits],
  );

  const selectedDeposit = useMemo(
    () =>
      availableDeposits.find(
        (d) => String(d.deposit_id) === String(safeValue.depositId),
      ) ||
      availableDeposits[0] ||
      null,
    [availableDeposits, safeValue.depositId],
  );

  useEffect(() => {
    if (!safeValue.enabled) {
      autoSelectedRef.current = false;
      return;
    }
    if (!safeValue.depositId && selectedDeposit && !autoSelectedRef.current) {
      autoSelectedRef.current = true;
      onChange({
        ...safeValue,
        depositId: String(selectedDeposit.deposit_id),
      });
    }
  }, [safeValue, selectedDeposit, onChange]);

  const invDue = Math.max(0, Number(invoiceRemaining || 0));
  const maxOffset = Math.min(selectedDeposit?.avail || 0, invDue);
  const applied = safeValue.enabled
    ? Math.min(maxOffset, Math.max(0, Number(safeValue.amount || 0)))
    : 0;
  const remainAfter = Math.max(
    0,
    invDue - Math.max(0, Number(cashAmount || 0)) - applied,
  );

  if (availableDeposits.length === 0) return null;

  const fieldStyle = {
    height: 36,
    borderRadius: 8,
    padding: "0 10px",
    border: "1px solid var(--line, #d9e9e5)",
    background: "var(--field, #ffffff)",
    color: "var(--txt, #12413c)",
    font: "inherit",
    fontSize: ".85rem",
    width: "100%",
  };

  return (
    <div
      style={{
        border: "1px solid var(--line, #d9e9e5)",
        background: "var(--soft, #eaf5f2)",
        borderRadius: 12,
        padding: 12,
        marginTop: 4,
      }}
    >
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontWeight: 700,
          fontSize: ".86rem",
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={Boolean(safeValue.enabled)}
          onChange={(e) => {
            const enabled = e.target.checked;
            const defDepositId = selectedDeposit
              ? String(selectedDeposit.deposit_id)
              : "";
            const defaultAmt = enabled
              ? Math.min(maxOffset, Number(safeValue.amount || maxOffset))
              : 0;
            onChange({
              ...safeValue,
              enabled,
              depositId: defDepositId,
              amount: Number(defaultAmt.toFixed(2)),
            });
          }}
        />
        <ShieldCheck size={16} style={{ color: "var(--teal, #0f766e)" }} />
        <span>
          {isEn
            ? "Apply from security deposit (Offset)"
            : "បង្រប់ពីប្រាក់កក់ (Deposit Offset)"}
        </span>
      </label>

      {safeValue.enabled && (
        <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 140px",
              gap: 8,
            }}
          >
            <select
              value={selectedDeposit ? String(selectedDeposit.deposit_id) : ""}
              onChange={(e) => {
                const nextId = e.target.value;
                const nextDep = availableDeposits.find(
                  (d) => String(d.deposit_id) === nextId,
                );
                const nextMax = Math.min(nextDep?.avail || 0, invDue);
                onChange({
                  ...safeValue,
                  depositId: nextId,
                  amount: Math.min(nextMax, Number(safeValue.amount || 0)),
                });
              }}
              style={fieldStyle}
            >
              {availableDeposits.map((d) => (
                <option key={d.deposit_id} value={d.deposit_id}>
                  #{d.deposit_id} — {isEn ? "Avail" : "សល់"}: {fmt(d.avail)}
                </option>
              ))}
            </select>

            <input
              type="number"
              step="0.01"
              min="0"
              max={maxOffset}
              value={safeValue.amount}
              onChange={(e) => {
                const raw = Number(e.target.value || 0);
                const clamped = Math.min(maxOffset, Math.max(0, raw));
                onChange({
                  ...safeValue,
                  amount: clamped,
                });
              }}
              style={fieldStyle}
            />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
              fontSize: ".82rem",
              color: "var(--muted, #6b8a85)",
            }}
          >
            <span>
              {isEn ? "Deposit used" : "កាត់ប្រាក់កក់"}:{" "}
              <b style={{ color: "var(--txt, #12413c)" }}>{fmt(applied)}</b>
            </span>
            <span>
              {isEn ? "Cash" : "សាច់ប្រាក់"}:{" "}
              <b style={{ color: "var(--txt, #12413c)" }}>{fmt(cashAmount)}</b>
            </span>
            <span>
              {isEn ? "Left due" : "នៅខ្វះ"}:{" "}
              <b
                style={{
                  color:
                    remainAfter > 0
                      ? "var(--coral, #c8483a)"
                      : "var(--teal, #0f766e)",
                }}
              >
                {fmt(remainAfter)}
              </b>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
