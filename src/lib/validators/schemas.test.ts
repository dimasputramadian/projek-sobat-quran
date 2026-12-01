import { describe, expect, it } from "vitest";
import { profileUpdateSchema } from "./schemas";

const base = { full_name: "Dimas", avatar_id: "avatar-1" };

describe("profileUpdateSchema", () => {
  it("username opsional: undefined / null / '' / kosong diterima", () => {
    expect(profileUpdateSchema.safeParse({ ...base }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ ...base, username: undefined }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ ...base, username: null }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ ...base, username: "" }).success).toBe(true);
  });

  it("username valid 3-24 karakter (huruf, angka, _)", () => {
    expect(profileUpdateSchema.safeParse({ ...base, username: "dimasmadian7" }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ ...base, username: "a_b_1" }).success).toBe(true);
  });

  it("username terlalu pendek / karakter tidak valid ditolak", () => {
    expect(profileUpdateSchema.safeParse({ ...base, username: "ab" }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ ...base, username: "a".repeat(25) }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ ...base, username: "nama buruk" }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ ...base, username: "nama-buruk" }).success).toBe(false);
  });

  it("avatar harus avatar-1..6", () => {
    expect(profileUpdateSchema.safeParse({ ...base, avatar_id: "avatar-7" }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ ...base, avatar_id: "x" }).success).toBe(false);
  });

  it("full_name minimal 2 karakter", () => {
    expect(profileUpdateSchema.safeParse({ ...base, full_name: "A" }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ ...base, full_name: "  " }).success).toBe(false);
  });

  it("tidak menerima role dari client", () => {
    const parsed = profileUpdateSchema.safeParse({ ...base, role: "admin" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect("role" in parsed.data).toBe(false);
    }
  });
});
