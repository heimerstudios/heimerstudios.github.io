// Only these fields are disclosed to a holder of an issued client link.
// Client name, company, email, internal retainer label and admin IDs stay private.
const services = [
  "3D Animation",
  "VFX",
  "Motion Graphic",
  "Brand Identity",
  "Graphic Designing",
  "Video Editing",
  "Web Development",
];
export function makeOffer(d) {
  const scope = d.scope.trim(),
    fee = Number(d.fee),
    rounds = Number(d.revisions.trim() || 2);
  const special = [
    d.timeline.trim() && "Timeline — " + d.timeline.trim(),
    ...d.extras.map((x) => x.title.trim() + " — " + x.body.trim()),
  ]
    .filter(Boolean)
    .join("\n");
  const invalid = (message) => ({ error: message });
  if (!services.includes(d.service))
    return invalid(
      "Select one listed studio service in Details. Describe all additional work in the scope.",
    );
  if (!Number.isInteger(fee) || fee < 400 || fee > 10000000)
    return invalid("Enter a fee from ₹400 to ₹1,00,00,000 before sharing.");
  if (scope.length < 10 || scope.length > 800)
    return invalid("Provide 10–800 characters of scope for the client.");
  if (!Number.isInteger(rounds) || rounds < 2 || rounds > 5)
    return invalid("Enter 2–5 revision rounds as a number, or leave blank for 2.");
  if (d.type === "short" && (d.project.trim().length < 2 || d.project.trim().length > 120))
    return invalid("Enter a client-facing project title of 2–120 characters.");
  if (d.pinned.common !== 1 || d.pinned[d.type] !== 1 || Object.keys(d.changes).length)
    return invalid(
      "Signing uses the original published terms. Restore clause edits and put any changes in Extra terms before sharing.",
    );
  if (special.length > 800)
    return invalid(
      "Timeline and extra terms together must fit in 800 characters for the signed copy.",
    );
  return {
    offer: {
      version: "1.1",
      type: d.type,
      project: d.type === "short" ? d.project.trim() : "",
      service: d.service,
      scope,
      fee,
      rounds,
      special,
      reference: "HS-" + d.invite.slice(0, 14).toUpperCase(),
    },
  };
}
