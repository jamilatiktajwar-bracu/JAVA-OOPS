import java.util.Arrays;

public class BikeDriver extends GenericDriver {
    public static String[] restrictedAreas = new String[0];
    public String type;

    public BikeDriver(String name, String type) {
        super(name);
        this.type = type;
    }

    public String acceptRide(boolean hasVehicle) {
        return super.acceptRide(hasVehicle) + "\n" + getName() + "'s driver profile is " + type;
    }

    public String toString() {
        return getName() + "'s driver profile is " + type;
    }

    // Notun restricted area add kora
    public static void restrictedAreas(String area) {
        restrictedAreas = Arrays.copyOf(restrictedAreas, restrictedAreas.length + 1);
        restrictedAreas[restrictedAreas.length - 1] = area;
    }

    public void fightRestriction(String[] areas) {
        for (String area : areas) {
            if (Arrays.asList(restrictedAreas).contains(area)) {
                System.out.println(getName() + " cannot enter " + area);
            } else {
                System.out.println(getName() + " can enter " + area);
            }
        }
    }
}
