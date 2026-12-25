public class Mage extends GameCharacter {
    public int intelligence;
    public int mana;

    public Mage(String name, int level, int intelligence, int mana, String weapon) {
        super(name, level, weapon);
        this.intelligence = intelligence;
        this.mana = mana;
        allCharacters[characterCount] = name;
        characterCount++;
        System.out.println("A new mage came to live");
    }

    // Damage calculate kora
    public void calculateDamage() {
        totalDamage = (getLevel() * intelligence) + (mana * 10);
    }

    public String toString() {
        return getCharacterInfo()
                + "\nCharacter Type: Mage"
                + "\nWeapon: " + weaponType
                + "\nIntelligence: " + intelligence + ", Mana: " + mana
                + "\nTotal Damage: " + totalDamage;
    }
}
