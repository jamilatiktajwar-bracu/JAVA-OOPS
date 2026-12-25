public class ElectricCar extends Vehicle {
    public static int evCount = 0;
    public int batteryCapacity;

    public ElectricCar(String model, int price, int batteryCapacity) {
        super(model, price);
        this.batteryCapacity = batteryCapacity;
        evCount++;
        vehicleId = String.format("EV%03d", evCount);
        System.out.println("Vehicle ID: " + vehicleId + " created");
    }

    public void vehicleDetail() {
        super.vehicleDetail();
        System.out.println("Type: Electric Vehicle");
        System.out.println("Battery Capacity: " + batteryCapacity + " kWh");
    }

    public static void markAsSoldEV(ElectricCar car) {
        car.sold = true;
    }
}
