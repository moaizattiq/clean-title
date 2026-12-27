"use client";

import { useState, useTransition } from "react";
import { Confirm } from "@/components/confirm";
import { decideAction } from "@/lib/server/actions";

type Props = { houseKey: string; rowIds: string[]; address: string; rejected: boolean };

export function HouseVerdict({ houseKey, rowIds, address, rejected }: Props) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  if (rejected) {
    return (
      <div>
        <button disabled={pending} className="button" onClick={() => startTransition(async () => {
          setMessage((await decideAction({ action: "restore", houseKey, rowIds }))?.message ?? "");
        })}>
          {pending ? "Bringing it back" : "Bring this house back"}
        </button>
        <p role="alert" className="error mt-2">{message}</p>
      </div>
    );
  }
  return (
    <Confirm open="Reject this house" openClass="button-plain text-danger" title={`Reject ${address}?`} confirm="Reject this house" danger
      action={() => decideAction({ action: "reject", houseKey, rowIds })}>
      <p>It leaves the clean list and stays out if a later file sends it again. You can bring it back on this page.</p>
    </Confirm>
  );
}
