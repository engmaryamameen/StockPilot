import {
  permissionChoices,
  withDependencies,
  type Permission,
} from "../../shared/permissions";

export function PermissionFields({
  value,
  onChange,
}: {
  value: Permission[];
  onChange: (permissions: Permission[]) => void;
}) {
  return (
    <fieldset className="permission-fields">
      <legend>Shop permissions</legend>
      <p>
        Choose what this person can see and change. You can update access later.
      </p>
      <div className="permission-grid">
        {permissionChoices.map(({ key, label, hint }) => (
          <label className="permission-choice" key={key}>
            <input
              type="checkbox"
              checked={value.includes(key)}
              onChange={(event) => {
                if (event.target.checked)
                  onChange(withDependencies([...value, key]));
                else {
                  const next = value.filter((item) => item !== key);
                  if (key === "products.view")
                    onChange(
                      next.filter(
                        (item) =>
                          item !== "products.manage" &&
                          item !== "stock.manage" &&
                          item !== "orders.manage",
                      ),
                    );
                  else if (key.endsWith(".view"))
                    onChange(
                      next.filter(
                        (item) => item !== key.replace(".view", ".manage"),
                      ),
                    );
                  else onChange(next);
                }
              }}
            />
            <span>
              <strong>{label}</strong>
              <small>{hint}</small>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
