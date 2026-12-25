public class Manager extends Employee {
    public double bonus;
    public double finalSalary;

    public Manager(String name, double baseSalary, int hoursWorked, double bonus) {
        super(name, baseSalary, hoursWorked);
        this.bonus = bonus;
    }

    // 40 ghontar beshi hole bonus
    public void calculateSalary() {
        finalSalary = getBaseSalary();
        if (getHoursWorked() > 40) {
            finalSalary += getBaseSalary() * bonus / 100;
        }
    }

    public void requestIncrement(int amount) {
        if (getHoursWorked() > 100) {
            setBaseSalary(getBaseSalary() + amount);
            System.out.println("$" + amount + " Increment approved.");
        } else if (getHoursWorked() > 80) {
            int half = amount / 2;
            setBaseSalary(getBaseSalary() + half);
            System.out.println("$" + half + " Increment approved.");
        } else {
            System.out.println("Increment denied.");
        }
    }

    public void displayInfo() {
        super.displayInfo();
        System.out.println("Bonus: " + bonus + " %");
        System.out.println("Final Salary: $" + finalSalary);
    }
}
