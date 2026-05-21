import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { assetsService } from "@/services/assets";
import { getErrorMessage } from "@/services/apiClient";
import { CONDITION_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Register a company asset. */
export function AssetFormModal({ open, onClose, onSuccess }: Props) {
  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [assetTag, setAssetTag] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [condition, setCondition] = useState("good");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [purchaseCost, setPurchaseCost] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ["assets", "category-options"],
    queryFn: () => assetsService.categoryOptions(),
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setCategory("");
      setName("");
      setAssetTag("");
      setSerialNumber("");
      setCondition("good");
      setPurchaseDate("");
      setPurchaseCost("");
      setCurrency("USD");
      setLocation("");
      setDescription("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!name.trim()) return setError("A name is required.");
    if (!assetTag.trim()) return setError("An asset tag is required.");

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        category: category || null,
        name: name.trim(),
        asset_tag: assetTag.trim(),
        serial_number: serialNumber,
        condition,
        currency,
        location,
        description,
      };
      if (purchaseDate) payload.purchase_date = purchaseDate;
      if (purchaseCost) payload.purchase_cost = purchaseCost;
      await assetsService.createAsset(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to register the asset."));
    } finally {
      setSaving(false);
    }
  }

  const categoryOptions = (categoriesQuery.data ?? []).map((c) => ({
    value: c.id,
    label: c.name,
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New asset"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Create
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Asset tag"
            value={assetTag}
            onChange={(e) => setAssetTag(e.target.value)}
          />
          <Input
            label="Serial number"
            value={serialNumber}
            onChange={(e) => setSerialNumber(e.target.value)}
          />
          <Select
            label="Category (optional)"
            placeholder="— None —"
            options={categoryOptions}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <Select
            label="Condition"
            options={CONDITION_OPTIONS}
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
          />
          <Input
            label="Purchase date"
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
          />
          <Input
            label="Purchase cost"
            type="number"
            value={purchaseCost}
            onChange={(e) => setPurchaseCost(e.target.value)}
          />
          <Input
            label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          />
          <Input
            label="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
