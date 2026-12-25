public class Warrior extends GameCharacter {
    public int strength;
    public int armor;

    public Warrior(String name, int level, int strength, int armor, String weapon) {
        super(name, level, weapon);
        this.strength = strength;
        this.armor = armor;
        allCharacters[characterCount] = name;
        characterCount++;
        System.out.println("A new warrior has arrived");
    }

    // Damage calculate kora
    public void calculateDamage() {
        totalDamage = (getLevel() * strength) + (armor * 50);
    }

    public String toString() {
        return getCharacterInfo()
                + "\nCharacter Type: Warrior"
                + "\nWeapon: " + weaponType
                + "\nStrength: " + strength + ", Armor: " + armor
                + "\nTotal Damage: " + totalDamage;
    }
}
